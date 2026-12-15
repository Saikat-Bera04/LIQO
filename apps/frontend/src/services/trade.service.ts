import { apiRequest } from './api-client';
import type { ExecuteResult, OrderSummary, QuoteSummary, Receipt, TradeRequest } from '@/types/trade';

const post = <T>(path: string, body: unknown) =>
  apiRequest<T>(path, { method: 'POST', body: JSON.stringify(body) });

export const tradeService = {
  /** Executable Jupiter quote (no transaction). */
  quote: (request: TradeRequest) => post<{ quote: QuoteSummary }>('/trade/quote', request),

  /** Quote plus an unsigned transaction for `taker` to sign in their wallet. */
  order: (request: TradeRequest & { taker: string }) => post<{ order: OrderSummary }>('/trade/order', request),

  /** Submits the wallet-signed transaction once per order (backend rejects duplicates). */
  execute: (signedTransaction: string, requestId: string) =>
    post<{ execution: ExecuteResult }>('/trade/execute', { signedTransaction, requestId }),

  /** Independent on-chain verification of a signature's balance changes. */
  receipt: (body: { signature: string; owner: string; inputMint: string; outputMint: string; requestId?: string }) =>
    post<{ receipt: Receipt }>('/trade/receipt', body),
};
