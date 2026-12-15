import { apiRequest } from './api-client';
import type {
  HealthResponse,
  TokenAnalyticsResponse,
  TokenMarketResponse,
  TokenPoolsResponse,
} from '@/types/market';

const enc = encodeURIComponent;

export const marketService = {
  getHealth: () => apiRequest<HealthResponse>('/health'),
  getTokenMarket: (mint: string) => apiRequest<TokenMarketResponse>(`/markets/token/${enc(mint)}`),
  getTokenPools: (mint: string) => apiRequest<TokenPoolsResponse>(`/pools/token/${enc(mint)}`),
  getTokenAnalytics: (mint: string) => apiRequest<TokenAnalyticsResponse>(`/analytics/${enc(mint)}`),
};
