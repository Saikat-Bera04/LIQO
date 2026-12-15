'use client';

import { marketService } from '@/services/market.service';
import { provenanceOf } from '@/lib/provenance';
import { useApi } from './useApi';

/** Pools containing `mint`, ranked by 24h volume (backend default). */
export function usePoolData(mint: string) {
  const { data, loading, error, reload } = useApi(() => marketService.getTokenPools(mint), `pools:${mint}`);
  return {
    pools: data?.pools ?? [],
    provenance: error
      ? provenanceOf('coingecko-onchain', null, false, error)
      : data
        ? provenanceOf('coingecko-onchain', data.fetchedAt, data.cached)
        : null,
    loading,
    error,
    reload,
  };
}
