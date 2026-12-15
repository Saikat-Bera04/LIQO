import type { OrderSummary, QuoteSummary } from '../../types/execution.types.js';
import { AppError } from '../../utils/errors.js';
import { jupiterClient, type JupiterClient, type JupiterOrder, type OrderParams } from './jupiter.client.js';
import { toQuoteSummary } from './jupiter.mapper.js';

export class JupiterService {
  constructor(private readonly client: JupiterClient = jupiterClient) {}

  /** Quote only (no taker): nothing to sign. */
  async quote(p: Omit<OrderParams, 'taker'>): Promise<QuoteSummary> {
    assertDistinctMints(p.inputMint, p.outputMint);
    const raw = await this.client.order(p);
    assertMatchesRequest(raw, p);
    return toQuoteSummary(raw);
  }

  /** Quote + unsigned transaction for `taker` to sign in their wallet. */
  async order(p: OrderParams & { taker: string }): Promise<OrderSummary> {
    assertDistinctMints(p.inputMint, p.outputMint);
    const raw = await this.client.order(p);
    assertMatchesRequest(raw, p);
    if (!raw.transaction) {
      throw new AppError(422, raw.errorMessage ?? 'Jupiter could not build a transaction for this order', 'ORDER_NOT_BUILDABLE', {
        jupiterErrorCode: raw.errorCode ?? null,
      });
    }
    return {
      ...toQuoteSummary(raw),
      taker: p.taker,
      transaction: raw.transaction,
      lastValidBlockHeight: raw.lastValidBlockHeight != null ? String(raw.lastValidBlockHeight) : null,
    };
  }

  execute(signedTransaction: string, requestId: string) {
    return this.client.execute(signedTransaction, requestId);
  }
}

function assertDistinctMints(a: string, b: string): void {
  if (a === b) throw new AppError(400, 'inputMint and outputMint must differ', 'VALIDATION_ERROR');
}

function assertMatchesRequest(raw: JupiterOrder, p: OrderParams): void {
  if (raw.inputMint !== p.inputMint || raw.outputMint !== p.outputMint || raw.inAmount !== p.amount) {
    throw new AppError(502, 'Jupiter response does not match the requested swap', 'UPSTREAM_MISMATCH');
  }
  if (BigInt(raw.outAmount) <= 0n) throw new AppError(422, 'Jupiter found no route with positive output', 'NO_ROUTE');
}

export const jupiterService = new JupiterService();
