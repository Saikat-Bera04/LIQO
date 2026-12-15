'use client';

import { SUPPORTED_SOLANA_TOKENS } from '@depthguard/config';
import { marketService } from '@/services/market.service';
import { provenanceOf } from '@/lib/provenance';
import type { TokenInfo } from '@/types/market';
import { useApi } from './useApi';

const TOKENS: TokenInfo[] = SUPPORTED_SOLANA_TOKENS.map((t) => ({ ...t }));

/** Tokens the app trades. Static config: mints and decimals never come from a price feed. */
export function useMarketData() {
  return { tokens: TOKENS };
}

/** Reference price, liquidity summary and price history for one token. */
export function useTokenMarket(mint: string) {
  const market = useApi(() => marketService.getTokenMarket(mint), `market:${mint}`);
  const analytics = useApi(() => marketService.getTokenAnalytics(mint), `analytics:${mint}`);
  return {
    market: market.data,
    analytics: analytics.data,
    provenance: market.error
      ? provenanceOf('coingecko-onchain', null, false, market.error)
      : market.data
        ? provenanceOf('coingecko-onchain', market.data.fetchedAt, market.data.cached)
        : null,
    loading: market.loading,
    analyticsLoading: analytics.loading,
    error: market.error,
    analyticsError: analytics.error,
    reload: async () => {
      await Promise.all([market.reload(), analytics.reload()]);
    },
  };
}
