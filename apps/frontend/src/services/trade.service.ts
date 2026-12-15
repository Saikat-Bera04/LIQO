import { apiRequest } from './api-client';
import type {
  GuardedQuoteRequest,
  QuoteApiResponse,
  TradeListResponse,
} from '@/types/trade';

export const tradeService = {
  createQuote: (payload: GuardedQuoteRequest) =>
    apiRequest<QuoteApiResponse>('/quotes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listTrades: () => apiRequest<TradeListResponse>('/trades'),
  verifyTransaction: (signature: string) =>
    apiRequest<{ verified: boolean; signature: string }>('/trades/verify', {
      method: 'POST',
      body: JSON.stringify({ signature }),
    }),
};
