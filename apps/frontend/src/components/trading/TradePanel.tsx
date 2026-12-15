'use client';

import { useEffect } from 'react';
import { ArrowUpDown } from 'lucide-react';
import { useGuardStatus } from '@/hooks/useGuardStatus';
import { NETWORKS } from '@/lib/networks';
import { switchNetwork } from '@/lib/switch-network';
import { useNetworkStore } from '@/stores/network.store';
import { useSwapExecution } from '@/hooks/useSwapExecution';
import { useTradeQuote } from '@/hooks/useTradeQuote';
import { useWallet } from '@/hooks/useWallet';
import {
  useExecutionStore,
  useTradeFormStore,
} from '@/stores/trade.store';
import type { TokenInfo } from '@/types/market';
import { ErrorState } from '@/components/common/ErrorState';
import { QuoteComparison } from './QuoteComparison';
import { SwapSummary } from './SwapSummary';
import { ExecutionStatus } from './ExecutionStatus';

interface TradePanelProps {
  tokens: TokenInfo[];
}

export function TradePanel({ tokens }: TradePanelProps) {
  const {
    inputMint,
    outputMint,
    amountInput,
    slippageBps,
    protectionMode,
    setInputMint,
    setOutputMint,
    setAmountInput,
    setSlippageBps,
    setProtectionMode,
    swapTokens,
  } = useTradeFormStore();

  const {
    phase,
    txSignature,
    receipt,
    executionError,
    confirmedByUser,
    setPhase,
    setExecutionError,
    setConfirmedByUser,
  } = useExecutionStore();

  const { connected, publicKey, connect } = useWallet();
  const { quote, quoteError, isFetchingQuote, fetchQuote } = useTradeQuote(tokens);
  const executeSwap = useSwapExecution();
  const guard = useGuardStatus();
  const cluster = useNetworkStore((s) => s.cluster);
  const network = NETWORKS[cluster];

  // The remembered cluster is restored after load, while the form starts with
  // mainnet defaults: keep the pair inside the selected network's token list.
  useEffect(() => {
    const mints = new Set(tokens.map((t) => t.mint));
    if (!mints.has(inputMint) || !mints.has(outputMint)) {
      setInputMint(tokens[0]!.mint);
      setOutputMint(tokens[1]!.mint);
    }
  }, [tokens, inputMint, outputMint, setInputMint, setOutputMint]);

  // Devnet has no Jupiter, so it is guarded only. On mainnet, guarded mode is
  // selectable only while the program is deployed there.
  useEffect(() => {
    if (!network.standardSwapAvailable && protectionMode !== 'anchor_guard') setProtectionMode('anchor_guard');
    else if (network.standardSwapAvailable && !guard.available && protectionMode === 'anchor_guard') setProtectionMode('standard_min_out');
  }, [guard.available, network.standardSwapAvailable, protectionMode, setProtectionMode]);

  const handleFetchQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfirmedByUser(false);
    setExecutionError(null);
    setPhase('quoting');
    const result = await fetchQuote();
    setPhase(result ? 'awaiting_confirmation' : 'failed');
  };

  const handleExecuteSwap = async () => {
    if (!quote || !confirmedByUser || !connected || !publicKey) return;
    if (Date.parse(quote.expiresAt) < Date.now()) {
      setPhase('failed');
      setExecutionError('Quote expired. Fetch a new quote before signing.');
      return;
    }
    await executeSwap(publicKey);
  };

  const busy = ['building_order', 'awaiting_wallet_signature', 'submitting', 'verifying'].includes(phase);
  const canExecute =
    Boolean(quote) && confirmedByUser && connected && !busy && (protectionMode !== 'anchor_guard' || guard.available);

  return (
    <div className="space-y-4">
      <form onSubmit={handleFetchQuote} className="liqo-box space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#0D0D0C]/65">
            Guarded Swap Ticket
          </h2>
          <button
            type="button"
            onClick={swapTokens}
            className="inline-flex items-center gap-1 rounded-full border border-[#0D0D0C]/15 bg-white px-3 py-1 text-[11px] font-medium text-[#0D0D0C] transition hover:border-[#0D0D0C]"
          >
            <ArrowUpDown className="h-3 w-3" />
            Flip Pair
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-xs">
            <span className="font-medium text-[#0D0D0C]/65">Pay Token</span>
            <select
              value={inputMint}
              onChange={(e) => setInputMint(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#0D0D0C]/15 bg-white px-3 py-2 text-xs text-[#0D0D0C] outline-none focus:border-[#0D0D0C]"
            >
              {tokens.map((t) => (
                <option key={t.mint} value={t.mint}>
                  {t.symbol} ({t.name})
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs">
            <span className="font-medium text-[#0D0D0C]/65">Receive Token</span>
            <select
              value={outputMint}
              onChange={(e) => setOutputMint(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#0D0D0C]/15 bg-white px-3 py-2 text-xs text-[#0D0D0C] outline-none focus:border-[#0D0D0C]"
            >
              {tokens.map((t) => (
                <option key={t.mint} value={t.mint}>
                  {t.symbol} ({t.name})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-xs">
            <span className="font-medium text-[#0D0D0C]/65">Amount</span>
            <input
              type="text"
              inputMode="decimal"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder="0.00"
              className="mt-1 w-full rounded-xl border border-[#0D0D0C]/15 bg-white px-3 py-2 font-mono text-xs text-[#0D0D0C] outline-none focus:border-[#0D0D0C]"
            />
          </label>

          <label className="block text-xs">
            <span className="font-medium text-[#0D0D0C]/65">Max Slippage (bps)</span>
            <input
              type="number"
              min={1}
              max={5000}
              value={slippageBps}
              onChange={(e) => setSlippageBps(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-[#0D0D0C]/15 bg-white px-3 py-2 font-mono text-xs text-[#0D0D0C] outline-none focus:border-[#0D0D0C]"
            />
          </label>
        </div>

        {cluster === 'devnet' ? (
          <p className="rounded-2xl border border-[#b45309]/30 bg-[#fffbeb] px-3.5 py-2.5 text-xs text-[#b45309]">
            Devnet: real on-chain transactions with test tokens (no value). Swaps go through Orca&apos;s devnet
            SOL/devUSDC pool, always wrapped in DepthGuard. Put your wallet on Devnet (Phantom: Testnet Mode).
          </p>
        ) : null}

        <div className="rounded-2xl border border-[#0D0D0C]/12 bg-[#FBF6EF]/80 p-3.5 text-xs">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#0D0D0C]/60">
            Execution Protection Mode
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:gap-4">
            <label className="flex items-center gap-2 text-[#0D0D0C]">
              <input
                type="radio"
                name="protectionMode"
                checked={protectionMode === 'standard_min_out'}
                disabled={busy}
                onChange={() =>
                  network.standardSwapAvailable ? setProtectionMode('standard_min_out') : switchNetwork('mainnet')
                }
              />
              <span>
                Standard Jupiter Minimum-Output
                {network.standardSwapAvailable ? '' : ' (Jupiter is mainnet only: switches to Mainnet)'}
              </span>
            </label>
            <label className={`flex items-center gap-2 ${guard.available ? 'text-[#0D0D0C]' : 'text-[#0D0D0C]/45'}`}>
              <input
                type="radio"
                name="protectionMode"
                checked={protectionMode === 'anchor_guard'}
                disabled={!guard.available || busy}
                onChange={() => setProtectionMode('anchor_guard')}
              />
              <span>
                DepthGuard on-chain guard
                {guard.loading
                  ? ' (checking…)'
                  : guard.available
                    ? ''
                    : ' (program not deployed on this network)'}
              </span>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="submit"
            disabled={isFetchingQuote || busy}
            className="rounded-full border border-[#0D0D0C] bg-[#0D0D0C] px-4 py-2 text-xs font-medium text-[#FBF6EF] transition hover:bg-transparent hover:text-[#0D0D0C] disabled:opacity-50"
          >
            {isFetchingQuote ? 'Fetching Quote…' : 'Get Executable Quote'}
          </button>

          {!connected ? (
            <button
              type="button"
              onClick={connect}
              className="rounded-full border border-[#0D0D0C]/20 bg-white px-4 py-2 text-xs font-medium text-[#0D0D0C] transition hover:border-[#0D0D0C]"
            >
              Connect Wallet to Sign
            </button>
          ) : (
            <button
              type="button"
              disabled={!canExecute}
              onClick={handleExecuteSwap}
              className="rounded-full border border-[#15803d] bg-[#15803d] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#166534] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Sign &amp; Execute in Wallet
            </button>
          )}
        </div>
      </form>

      {quoteError ? (
        <ErrorState title="Quote unavailable" message={quoteError} />
      ) : null}

      <QuoteComparison quote={quote} tokens={tokens} />

      <SwapSummary
        quote={quote}
        tokens={tokens}
        walletAddress={publicKey}
        protectionMode={protectionMode}
        confirmed={confirmedByUser}
        onToggleConfirm={setConfirmedByUser}
      />

      <ExecutionStatus
        phase={phase}
        txSignature={txSignature}
        receipt={receipt}
        error={executionError}
      />
    </div>
  );
}
