'use client';

import { useCallback, useEffect, useState } from 'react';
import { marketService } from '@/services/market.service';
import { useMarketStore } from '@/stores/market.store';
import type { DataProvenance, MarketSummary, TokenInfo } from '@/types/market';

export function useMarketData() {
  const { setSupportedTokens } = useMarketStore();
  const [tokens, setTokens] = useState<TokenInfo[]>([]);
  const [markets, setMarkets] = useState<MarketSummary[]>([]);
  const [provenance, setProvenance] = useState<DataProvenance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tokensRes, marketsRes] = await Promise.all([
        marketService.getSupportedTokens(),
        marketService.getMarkets(),
      ]);
      setTokens(tokensRes.tokens);
      setSupportedTokens(tokensRes.tokens);
      setMarkets(marketsRes.markets);
      setProvenance(marketsRes.provenance);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load market intelligence.'
      );
      setProvenance({
        status: 'unavailable',
        source: 'depthguard-backend',
        fetchedAt: null,
        stale: true,
        note: 'Backend unreachable or returned an error.',
      });
    } finally {
      setLoading(false);
    }
  }, [setSupportedTokens]);

  useEffect(() => {
    void load();
  }, [load]);

  return { tokens, markets, provenance, loading, error, reload: load };
}
