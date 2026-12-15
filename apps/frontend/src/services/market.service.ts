import type { HealthResponse } from '@depthguard/shared-types';
import { apiRequest } from './api-client';
import type {
  MarketOverviewResponse,
  PoolListResponse,
  TokenListResponse,
} from '@/types/market';

export const marketService = {
  getHealth: () => apiRequest<HealthResponse>('/health'),
  getSupportedTokens: () => apiRequest<TokenListResponse>('/markets/tokens'),
  getMarkets: () => apiRequest<MarketOverviewResponse>('/markets'),
  getPools: (pair?: string) =>
    apiRequest<PoolListResponse>(
      pair ? `/pools?pair=${encodeURIComponent(pair)}` : '/pools'
    ),
};
