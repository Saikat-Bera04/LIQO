import { describe, expect, it } from 'vitest';
import { impliedQuotePrice, quoteDeviation } from '../../src/algorithms/price-deviation.js';

describe('quoteDeviation', () => {
  it('D = |Pq − Pr| / Pr × 100 with both prices returned', () => {
    expect(quoteDeviation('99', '100')).toEqual({
      deviationPct: 1,
      signedDeviationPct: -1,
      quotePrice: '99',
      referencePrice: '100',
    });
  });

  it('reports missing prices instead of returning 0', () => {
    expect(quoteDeviation('1', null)).toEqual({ missingReason: 'Reference price unavailable' });
    expect(quoteDeviation(0, '1')).toEqual({ missingReason: 'Quote price unavailable' });
  });
});

describe('impliedQuotePrice', () => {
  it('converts base units with token decimals (0.1 SOL → 5.559737 USDC)', () => {
    expect(impliedQuotePrice('100000000', 9, '5559737', 6)!.toString()).toBe('55.59737');
  });
});
