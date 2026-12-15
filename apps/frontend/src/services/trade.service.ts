import { apiRequest } from './api-client';
import type { Cluster } from '@/lib/networks';
import type { ExecuteResult, GuardedOrderSummary, GuardedSubmitResult, OrderSummary, QuoteSummary, Receipt, TradeRequest } from '@/types/trade';

const post = <T>(path: string, body: unknown) =>
  apiRequest<T>(path, { method: 'POST', body: JSON.stringify(body) });

export const tradeService = {
  /** Executable Jupiter quote (no transaction). */
  quote: (request: TradeRequest & { cluster: Cluster }) => post<{ quote: QuoteSummary }>('/trade/quote', request),

  /** Quote plus an unsigned transaction for `taker` to sign in their wallet. */
  order: (request: TradeRequest & { taker: string }) => post<{ order: OrderSummary }>('/trade/order', request),

  /** Submits the wallet-signed transaction once per order (backend rejects duplicates). */
  execute: (signedTransaction: string, requestId: string) =>
    post<{ execution: ExecuteResult }>('/trade/execute', { signedTransaction, requestId }),

  /** Jupiter route wrapped in DepthGuard's begin/finalize instructions; unsigned. 503 when the program is not deployed. */
  guardedOrder: (request: TradeRequest & { taker: string; cluster: Cluster }) =>
    post<{ order: GuardedOrderSummary }>('/trade/guarded-order', request),

  /** Backend sends the signed guarded transaction once, only if it is exactly the one issued. */
  guardedSubmit: (signedTransaction: string, requestId: string) =>
    post<{ submission: GuardedSubmitResult }>('/trade/guarded-submit', { signedTransaction, requestId }),

  /** Independent on-chain verification of a signature's balance changes. */
  receipt: (body: { signature: string; owner: string; inputMint: string; outputMint: string; requestId?: string; cluster: Cluster }) =>
    post<{ receipt: Receipt }>('/trade/receipt', body),
};
