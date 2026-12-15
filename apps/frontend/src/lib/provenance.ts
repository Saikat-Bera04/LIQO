import type { DataProvenance } from '@/types/market';

/** Builds the freshness badge model from a backend response's timestamps. */
export function provenanceOf(
  source: string,
  fetchedAt: string | null,
  cached: boolean,
  errorNote?: string
): DataProvenance {
  if (!fetchedAt) {
    return { status: 'unavailable', source, fetchedAt: null, stale: true, note: errorNote };
  }
  return { status: cached ? 'cached' : 'live', source, fetchedAt, stale: false };
}
