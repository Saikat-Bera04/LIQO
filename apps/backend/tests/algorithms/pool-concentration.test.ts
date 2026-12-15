import { describe, expect, it } from 'vitest';
import { poolConcentration } from '../../src/algorithms/pool-concentration.js';

describe('poolConcentration', () => {
  it('computes shares and HHI = Σ share²', () => {
    const r = poolConcentration([
      { address: 'a', liquidityUsd: '50' },
      { address: 'b', liquidityUsd: '30' },
      { address: 'c', liquidityUsd: '20' },
    ]);
    if (!('hhi' in r)) throw new Error('expected result');
    expect(r.shares.map((s) => s.share)).toEqual([0.5, 0.3, 0.2]);
    expect(r.hhi).toBeCloseTo(0.25 + 0.09 + 0.04, 10);
    expect(r.poolsUsed).toBe(3);
    expect(r.totalLiquidityUsd).toBe('100');
  });

  it('deduplicates pools so liquidity is not double counted', () => {
    const r = poolConcentration([
      { address: 'a', liquidityUsd: '50' },
      { address: 'a', liquidityUsd: '50' },
      { address: 'b', liquidityUsd: '50' },
    ]);
    if (!('hhi' in r)) throw new Error('expected result');
    expect(r.duplicatesRemoved).toBe(1);
    expect(r.hhi).toBeCloseTo(0.5, 10);
  });

  it('excludes invalid liquidity and reports it', () => {
    const r = poolConcentration([
      { address: 'a', liquidityUsd: null },
      { address: 'b', liquidityUsd: '0' },
      { address: 'c', liquidityUsd: '10' },
    ]);
    if (!('hhi' in r)) throw new Error('expected result');
    expect(r.invalidExcluded).toBe(2);
    expect(r.hhi).toBe(1);
  });

  it('returns missing for no usable pools', () => {
    expect(poolConcentration([])).toHaveProperty('missingReason');
  });
});
