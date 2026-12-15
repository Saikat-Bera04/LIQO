'use client';

import { useCallback } from 'react';
import { VersionedTransaction } from '@solana/web3.js';
import { saveTrade } from '@/lib/history';
import { useNetworkStore } from '@/stores/network.store';
import { useWallet } from './useWallet';
import { tradeService } from '@/services/trade.service';
import { useExecutionStore, useQuoteStore, useTradeFormStore } from '@/stores/trade.store';
import type { Receipt } from '@/types/trade';

const RECEIPT_ATTEMPTS = 15;
const RECEIPT_INTERVAL_MS = 2_000;

const fromBase64 = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Order → wallet signature → one submission → on-chain receipt.
 * The backend never signs: the wallet holder authorizes every swap, and
 * success is only reported once the receipt endpoint confirms the balance change.
 *
 * Standard mode (mainnet): Jupiter /order, relayed through Jupiter /execute.
 * Guarded mode: the route (Jupiter /build on mainnet, Orca on devnet) wrapped
 * in DepthGuard begin/finalize, sent by the backend over RPC; success
 * additionally needs the program's on-chain receipt. Devnet is guarded only.
 */
export function useSwapExecution() {
  const { slippageBps, protectionMode } = useTradeFormStore();
  const { quote } = useQuoteStore();
  const { setPhase, setTxSignature, setReceipt, setExecutionError } = useExecutionStore();
  const cluster = useNetworkStore((s) => s.cluster);
  const { signTransaction } = useWallet();

  return useCallback(
    async (owner: string) => {
      if (!quote || !signTransaction) {
        setPhase('failed');
        setExecutionError('Connect a wallet that supports transaction signing.');
        return;
      }
      // Trade exactly what was quoted and reviewed, even if the form changed since.
      const { inputMint, outputMint } = quote;
      setExecutionError(null);
      setTxSignature(null);
      setReceipt(null);

      try {
        const guarded = cluster === 'devnet' || protectionMode === 'anchor_guard';
        const request = { inputMint, outputMint, amount: quote.inAmount, slippageBps, taker: owner };
        setPhase('building_order');
        const { order } = guarded
          ? await tradeService.guardedOrder({ ...request, cluster })
          : await tradeService.order(request);
        // The order is a fresh quote: never sign for less than the user reviewed.
        if (BigInt(order.minOutAmount) < BigInt(quote.minOutAmount)) {
          throw new Error(
            guarded
              ? `The guarded route’s minimum output (${order.minOutAmount}) is below the reviewed quote (${quote.minOutAmount}): the route or pool price changed since the quote. Fetch a new quote.`
              : 'The price moved: the order’s minimum output is below the reviewed quote. Fetch a new quote.'
          );
        }

        setPhase('awaiting_wallet_signature');
        const tx = VersionedTransaction.deserialize(fromBase64(order.transaction));
        const signed = await signTransaction(tx);

        setPhase('submitting');
        const signedB64 = toBase64(signed.serialize());
        let signature: string;
        if (guarded) {
          ({ signature } = (await tradeService.guardedSubmit(signedB64, order.requestId)).submission);
        } else {
          const { execution } = await tradeService.execute(signedB64, order.requestId);
          if (!execution.signature) {
            throw new Error(execution.error ?? 'Jupiter did not return a transaction signature.');
          }
          signature = execution.signature;
        }
        setTxSignature(signature);
        saveTrade({
          signature,
          owner,
          inputMint,
          outputMint,
          inAmount: order.inAmount,
          quotedOutAmount: order.outAmount,
          minOutAmount: order.minOutAmount,
          requestId: order.requestId,
          submittedAt: new Date().toISOString(),
          cluster,
        });

        setPhase('verifying');
        let receipt: Receipt | null = null;
        for (let i = 0; i < RECEIPT_ATTEMPTS; i++) {
          ({ receipt } = await tradeService.receipt({
            signature,
            owner,
            inputMint,
            outputMint,
            requestId: order.requestId,
            cluster,
          }));
          if (receipt.status !== 'pending' && receipt.status !== 'not_found') break;
          await sleep(RECEIPT_INTERVAL_MS);
        }
        setReceipt(receipt);
        if (receipt?.status === 'success' && (!guarded || receipt.guard)) {
          setPhase('verified');
        } else {
          setPhase('failed');
          setExecutionError(
            receipt?.status === 'pending' || receipt?.status === 'not_found'
              ? 'Not confirmed yet. Check the History page later; it re-verifies on-chain.'
              : receipt?.status === 'success'
                ? 'Settled without a DepthGuard receipt: not a protected execution.'
                : `On-chain verification: ${receipt?.status ?? 'unknown'}.`
          );
        }
      } catch (err) {
        setPhase('failed');
        setExecutionError(err instanceof Error ? err.message : 'Execution failed.');
      }
    },
    [cluster, protectionMode, quote, signTransaction, setExecutionError, setPhase, setReceipt, setTxSignature, slippageBps]
  );
}
