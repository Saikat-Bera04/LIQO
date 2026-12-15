import { describe, expect, it } from 'vitest';
import { buildPriceImpactReport } from '../../src/algorithms/price-impact.js';

describe('buildPriceImpactReport', () => {
  it('keeps estimated impact, quote deviation and realized deviation distinct', () => {
    const r = buildPriceImpactReport({ jupiterPriceImpactPct: -0.02, quoteToReferenceSignedPct: -0.15, tradeNotionalUsd: 5.5 });
    expect(r.estimatedImpactPct).toBe(-0.02);
    expect(r.estimatedImpactSource).toBe('jupiter-route');
    expect(r.quoteToReferenceDeviationPct).toBe(-0.15);
    expect(r.realizedExecutionDeviationPct).toBeNull();
    expect(r.missing).toEqual([]);
  });

  it('lists what is missing rather than inferring impact from TVL', () => {
    const r = buildPriceImpactReport({ jupiterPriceImpactPct: null, quoteToReferenceSignedPct: null, tradeNotionalUsd: null });
    expect(r.estimatedImpactPct).toBeNull();
    expect(r.missing).toHaveLength(3);
  });
});
