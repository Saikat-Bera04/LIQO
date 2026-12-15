'use client';

import { marketService } from '@/services/market.service';
import { useApi } from './useApi';

/** Whether the backend's cluster has the DepthGuard program deployed (from GET /api/health). */
export function useGuardStatus() {
  const { data, loading, error } = useApi(() => marketService.getHealth(), 'health');
  const status = data?.integrations.depthguard ?? null;
  return { available: status?.deployed === true, status, loading, error };
}
