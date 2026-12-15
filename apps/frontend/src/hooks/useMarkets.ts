'use client';

import { useEffect, useState } from 'react';
import { depthguardApi } from '@/services/api';
import type { MarketSummary } from '@/types';

export function useMarkets() {
  const [markets, setMarkets] = useState<MarketSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    depthguardApi
      .getMarkets()
      .then((res) => {
        if (active) setMarkets(res.markets);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load markets');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { markets, loading, error };
}
