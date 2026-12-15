import { env } from '../../config/env.js';
import type { Receipt } from '../../types/execution.types.js';
import { Decimal, round } from '../../utils/decimal.js';
import { guardReceipts } from '../guard/guard.receipt.js';
import { SolanaClient } from '../solana/solana.client.js';
import { TransactionService, ownerDelta, ownerSigned, transactionService } from '../solana/transaction.service.js';

export interface ReceiptRequest {
  signature: string;
  owner: string;
  inputMint: string;
  outputMint: string;
  quotedOutAmount?: string;
  minOutAmount?: string;
  /** Set for guarded orders: success then also requires DepthGuard's receipt for this trade id. */
  guardTradeId?: string;
}

/**
 * Verifies a swap on-chain. A returned signature alone is never treated as
 * success: the transaction must be confirmed, error-free, signed by the
 * owner, and must have increased the owner's output-token balance.
 */
export class ReceiptService {
  constructor(
    private readonly txs: TransactionService = transactionService,
    private readonly guardProgramId: string = env.DEPTHGUARD_PROGRAM_ID
  ) {}

  async verify(req: ReceiptRequest): Promise<Receipt> {
    const checks: string[] = [];
    const base: Receipt = {
      signature: req.signature,
      owner: req.owner,
      status: 'not_found',
      confirmationStatus: null,
      slot: null,
      blockTime: null,
      ownerSigned: null,
      onChainError: null,
      feeLamports: null,
      inputDelta: null,
      outputDelta: null,
      realizedExecutionDeviationPct: null,
      guard: null,
      checks,
    };

    const status = await this.txs.status(req.signature);
    if (!status) {
      checks.push('Signature not found on the cluster (may not have propagated yet — retry shortly).');
      return base;
    }
    base.confirmationStatus = status.confirmationStatus ?? null;
    base.slot = status.slot;
    if (status.err) {
      checks.push('Transaction failed on-chain.');
      return { ...base, status: 'failed', onChainError: status.err };
    }
    if (status.confirmationStatus !== 'confirmed' && status.confirmationStatus !== 'finalized') {
      checks.push('Transaction is not yet confirmed.');
      return { ...base, status: 'pending' };
    }
    checks.push(`Confirmation status: ${status.confirmationStatus}.`);

    const tx = await this.txs.transaction(req.signature);
    if (!tx || !tx.meta) {
      checks.push('Confirmed but transaction details not yet available.');
      return { ...base, status: 'pending' };
    }
    base.blockTime = tx.blockTime ? new Date(tx.blockTime * 1000).toISOString() : null;
    base.feeLamports = tx.meta.fee;
    if (tx.meta.err) {
      checks.push('Transaction meta reports an error.');
      return { ...base, status: 'failed', onChainError: tx.meta.err };
    }

    base.ownerSigned = ownerSigned(tx, req.owner);
    if (!base.ownerSigned) {
      checks.push('Owner did not sign this transaction.');
      return { ...base, status: 'failed' };
    }
    checks.push('Owner signed the transaction.');

    base.guard =
      guardReceipts(tx, this.guardProgramId).find(
        (r) => r.user === req.owner && r.outputMint === req.outputMint && (!req.guardTradeId || r.tradeId === req.guardTradeId)
      ) ?? null;
    if (base.guard) {
      checks.push(
        `DepthGuard receipt: trade ${base.guard.tradeId} received ${base.guard.receivedAmount} ≥ minimum ${base.guard.minimumOutput}, enforced on-chain.`
      );
    } else if (req.guardTradeId) {
      checks.push(`No DepthGuard receipt for trade ${req.guardTradeId}: this was not a protected execution.`);
      return { ...base, status: 'failed' };
    }

    base.inputDelta = ownerDelta(tx, req.owner, req.inputMint);
    base.outputDelta = ownerDelta(tx, req.owner, req.outputMint);
    const out = base.outputDelta ? BigInt(base.outputDelta.delta) : null;

    if (out === null || out <= 0n) {
      checks.push('No positive output-token balance change for the owner.');
      return { ...base, status: 'failed' };
    }
    checks.push(`Owner received ${out} base units of the output token.`);

    if (req.quotedOutAmount && BigInt(req.quotedOutAmount) > 0n) {
      base.realizedExecutionDeviationPct = round(
        new Decimal(out.toString()).minus(req.quotedOutAmount).div(req.quotedOutAmount).mul(100),
        6
      );
    }
    if (req.minOutAmount && out < BigInt(req.minOutAmount)) {
      checks.push(`Output below the quoted minimum (${req.minOutAmount}).`);
      return { ...base, status: 'below_minimum' };
    }
    return { ...base, status: 'success' };
  }
}

export const receiptService = new ReceiptService();

/** Receipts are read from the cluster the transaction was sent to. */
export const receiptServices = {
  mainnet: receiptService,
  devnet: new ReceiptService(new TransactionService(new SolanaClient(env.DEVNET_RPC_URL))),
} as const;
