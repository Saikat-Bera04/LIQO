import { describe, expect, it } from 'vitest';
import { annualize, historicalVolatility, logReturns, rollingVolatility, sampleStdDev } from '../../src/algorithms/volatility.js';
import { Decimal } from '../../src/utils/decimal.js';

describe('logReturns', () => {
  it('computes ln(P_t / P_t-1)', () => {
    const { returns } = logReturns([100, 110, 99]);
    expect(returns.map((r) => r.toNumber())).toEqual([
      expect.closeTo(Math.log(1.1), 12),
      expect.closeTo(Math.log(0.9), 12),
    ]);
  });

  it('rejects zero, negative, missing and non-numeric prices and does not bridge across them', () => {
    const { returns, rejectedPrices } = logReturns([100, 0, 105, null, undefined, 'abc', -1, 110, 121]);
    expect(rejectedPrices).toBe(5); // 0, null, undefined, abc, -1
    // only 110 → 121 is a valid consecutive pair (100→0 and 0→105 are broken)
    expect(returns).toHaveLength(1);
    expect(returns[0]!.toNumber()).toBeCloseTo(Math.log(1.1), 12);
  });

  it('accepts numeric strings', () => {
    expect(logReturns(['1.5', '3']).returns[0]!.toNumber()).toBeCloseTo(Math.log(2), 12);
  });
});

describe('sampleStdDev (n − 1)', () => {
  it('matches the hand-computed sample standard deviation', () => {
    // values 2,4,4,4,5,5,7,9: mean 5, Σ(x−μ)² = 32, sample var = 32/7
    const sd = sampleStdDev([2, 4, 4, 4, 5, 5, 7, 9].map((v) => new Decimal(v)))!;
    expect(sd.toNumber()).toBeCloseTo(Math.sqrt(32 / 7), 12);
  });

  it('returns null for fewer than two values', () => {
    expect(sampleStdDev([new Decimal(1)])).toBeNull();
  });
});

describe('historicalVolatility', () => {
  it('uses only the most recent `window` returns', () => {
    const prices = [100, 200, 100, 101, 102.01, 103.0301]; // last 3 returns all ln(1.01)
    const hv = historicalVolatility(prices, { window: 3, minReturns: 2 });
    expect(hv.returnsUsed).toBe(3);
    expect(hv.sigma).toBeCloseTo(0, 12);
  });

  it('reports missing instead of returning 0 when data is insufficient', () => {
    const hv = historicalVolatility([100, 101, 0, 102], { window: 24, minReturns: 12 });
    expect(hv.sigma).toBeNull();
    expect(hv.missingReason).toMatch(/need at least 12/);
  });

  it('two-return example equals |r1 − r2| / √2', () => {
    const hv = historicalVolatility([100, 110, 99], { window: 10, minReturns: 2 });
    expect(hv.sigma).toBeCloseTo(Math.abs(Math.log(1.1) - Math.log(0.9)) / Math.SQRT2, 12);
  });
});

describe('rollingVolatility', () => {
  it('emits null until a full window is available', () => {
    const r = rollingVolatility([100, 110, 99, 99, 110], 2);
    expect(r[0]).toBeNull();
    expect(r.slice(1).every((v) => typeof v === 'number')).toBe(true);
    expect(r).toHaveLength(4);
  });
});

describe('annualize', () => {
  it('scales by √periodsPerYear', () => {
    expect(annualize(0.01, 8760)).toBeCloseTo(0.01 * Math.sqrt(8760), 10);
  });
});
