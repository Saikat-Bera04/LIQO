import { Decimal, toPositiveDecimal } from '../utils/decimal.js';

export interface LogReturnsResult {
  returns: Decimal[];
  /** Prices that were missing, zero, negative or non-numeric. */
  rejectedPrices: number;
}

/**
 * r(t) = ln(P(t) / P(t-1)) over consecutive valid prices.
 * An invalid price breaks the chain: no return is computed across it.
 */
export function logReturns(prices: readonly unknown[]): LogReturnsResult {
  const returns: Decimal[] = [];
  let rejectedPrices = 0;
  let prev: Decimal | null = null;
  for (const p of prices) {
    const cur = toPositiveDecimal(p);
    if (!cur) {
      rejectedPrices++;
      prev = null;
      continue;
    }
    if (prev) returns.push(cur.div(prev).ln());
    prev = cur;
  }
  return { returns, rejectedPrices };
}

/** sigma = sqrt( sum((r - mean)^2) / (n - 1) ). null when n < 2. */
export function sampleStdDev(values: readonly Decimal[]): Decimal | null {
  const n = values.length;
  if (n < 2) return null;
  const mean = values.reduce((acc, v) => acc.plus(v), new Decimal(0)).div(n);
  const ss = values.reduce((acc, v) => acc.plus(v.minus(mean).pow(2)), new Decimal(0));
  return ss.div(n - 1).sqrt();
}

export interface VolatilityResult {
  /** Per-period stdev of log returns (not annualized). */
  sigma: number | null;
  returnsUsed: number;
  rejectedPrices: number;
  window: number;
  missingReason?: string;
}

/** Historical volatility over the most recent `window` returns. */
export function historicalVolatility(
  prices: readonly unknown[],
  opts: { window: number; minReturns: number }
): VolatilityResult {
  const { returns, rejectedPrices } = logReturns(prices);
  const used = returns.slice(-opts.window);
  if (used.length < Math.max(2, opts.minReturns)) {
    return {
      sigma: null,
      returnsUsed: used.length,
      rejectedPrices,
      window: opts.window,
      missingReason: `Only ${used.length} valid returns; need at least ${Math.max(2, opts.minReturns)}`,
    };
  }
  const sigma = sampleStdDev(used)!;
  return { sigma: sigma.toNumber(), returnsUsed: used.length, rejectedPrices, window: opts.window };
}

/** Rolling sigma for each position with a full window of returns (null before that). */
export function rollingVolatility(prices: readonly unknown[], window: number): (number | null)[] {
  const { returns } = logReturns(prices);
  return returns.map((_, i) => (i + 1 < window ? null : sampleStdDev(returns.slice(i + 1 - window, i + 1))!.toNumber()));
}

/**
 * Annualizes a per-period sigma by sqrt(periodsPerYear). Callers must state
 * the data frequency and trading-calendar assumption alongside the result.
 */
export function annualize(sigma: number, periodsPerYear: number): number {
  return new Decimal(sigma).mul(new Decimal(periodsPerYear).sqrt()).toNumber();
}
