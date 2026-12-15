'use client';

import { marketService } from '@/services/market.service';
import { useNetworkStore } from '@/stores/network.store';
import { useApi } from './useApi';

/** Whether DepthGuard is deployed on the selected cluster, as the backend sees it (GET /api/health). */
export function useGuardStatus() {
  const cluster = useNetworkStore((s) => s.cluster);
  const { data, loading, error } = useApi(() => marketService.getHealth(), 'health');
  const status = data?.integrations.depthguard[cluster] ?? null;
  return { available: status?.deployed === true, status, loading, error };
}
