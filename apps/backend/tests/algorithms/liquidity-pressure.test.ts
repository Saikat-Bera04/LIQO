import { describe, expect, it } from 'vitest';
import { liquidityPressure } from '../../src/algorithms/liquidity-pressure.js';
import { Decimal } from '../../src/utils/decimal.js';

const ts = '2026-12-15T09:00:00.000Z';

describe('liquidityPressure', () => {
  it('returns ratio, percentage, interpretation, confidence and timestamp', () => {
    const r = liquidityPressure({ tradeNotionalUsd: 10_000, observedLiquidityUsd: '1000000', poolsObserved: 4, dataTimestamp: ts });
    expect(r).toMatchObject({ ratio: 0.01, percentage: 1, confidence: 'high', dataTimestamp: ts });
    if ('ratio' in r) {
      expect(r.interpretation).toMatch(/Material/);
      expect(r.note).toMatch(/not an estimate of price impact/);
    }
  });

  it('accepts Decimal inputs (regression: notional was silently dropped)', () => {
    const r = liquidityPressure({ tradeNotionalUsd: new Decimal(5), observedLiquidityUsd: new Decimal(1000), poolsObserved: 2, dataTimestamp: ts });
    expect(r).toMatchObject({ ratio: 0.005, confidence: 'medium' });
  });

  it('confidence degrades with fewer pools', () => {
    const one = liquidityPressure({ tradeNotionalUsd: 1, observedLiquidityUsd: 100, poolsObserved: 1, dataTimestamp: ts });
    expect(one).toMatchObject({ confidence: 'low' });
  });

  it('reports missing liquidity instead of dividing by zero', () => {
    expect(liquidityPressure({ tradeNotionalUsd: 10, observedLiquidityUsd: null, poolsObserved: 0, dataTimestamp: ts })).toEqual({
      missingReason: expect.stringMatching(/No eligible pool liquidity/),
    });
    expect(liquidityPressure({ tradeNotionalUsd: 10, observedLiquidityUsd: 0, poolsObserved: 1, dataTimestamp: ts })).toHaveProperty('missingReason');
  });
});
