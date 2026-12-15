import { clamp } from '../utils/errors.js';

/**
 * Computes realized volatility score on a 0..100 scale from a series of recent prices.
 */
export function computeVolatilityScore(prices: number[]): number {
  if (prices.length < 2) {
    return 0;
  }

  const returns: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    const prev = prices[i - 1];
    const curr = prices[i];
    if (prev !== undefined && curr !== undefined && prev > 0 && curr > 0) {
      returns.push(Math.log(curr / prev));
    }
  }

  if (returns.length === 0) {
    return 0;
  }

  const mean = returns.reduce((acc, r) => acc + r, 0) / returns.length;
  const variance =
    returns.reduce((acc, r) => acc + (r - mean) ** 2, 0) / returns.length;
  const stdev = Math.sqrt(variance);

  // Normalize: 5% period stdev maps to ~100 risk score
  return clamp(Math.round((stdev / 0.05) * 100), 0, 100);
}
