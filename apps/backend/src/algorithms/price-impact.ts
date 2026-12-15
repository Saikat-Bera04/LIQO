/**
 * Estimates constant-product price impact in basis points (bps) for a given trade size.
 */
export function estimatePriceImpactBps(
  tradeSizeUsd: number,
  poolReserveUsd: number
): number {
  if (poolReserveUsd <= 0 || tradeSizeUsd <= 0) {
    return 0;
  }
  const impactFraction = tradeSizeUsd / (poolReserveUsd + tradeSizeUsd);
  return Math.round(impactFraction * 10_000);
}
