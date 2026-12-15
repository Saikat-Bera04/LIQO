'use client';

import { useCallback, useEffect, useState } from 'react';
import { marketService } from '@/services/market.service';
import type { DataProvenance, PoolDepthMetric } from '@/types/market';

export function usePoolData(pair?: string) {
  const [pools, setPools] = useState<PoolDepthMetric[]>([]);
  const [provenance, setProvenance] = useState<DataProvenance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await marketService.getPools(pair);
      setPools(res.pools);
      setProvenance(res.provenance);
    } catch (err) {
      setPools([]);
      setError(
        err instanceof Error ? err.message : 'Pool depth data is currently unavailable.'
      );
      setProvenance({
        status: 'unavailable',
        source: 'coingecko-onchain',
        fetchedAt: null,
        stale: true,
      });
    } finally {
      setLoading(false);
    }
  }, [pair]);

  useEffect(() => {
    void load();
  }, [load]);

  return { pools, provenance, loading, error, reload: load };
}
