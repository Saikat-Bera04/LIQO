/**
 * Computes absolute price deviation in basis points between pool spot price and oracle/reference price.
 */
export function computePriceDeviationBps(
  spotPriceUsd: number,
  referencePriceUsd: number
): number {
  if (referencePriceUsd <= 0 || spotPriceUsd <= 0) {
    return 0;
  }
  const deviation = Math.abs(spotPriceUsd - referencePriceUsd) / referencePriceUsd;
  return Math.round(deviation * 10_000);
}
