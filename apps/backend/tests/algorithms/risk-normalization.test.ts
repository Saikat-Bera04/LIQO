import { describe, expect, it } from 'vitest';
import { classify, normalize } from '../../src/algorithms/risk-normalization.js';
import { DEFAULT_RISK_CONFIG } from '../../src/config/constants.js';

describe('normalize', () => {
  const band = { low: 1, high: 3 };
  it('maps to 0 at/below low, 100 at/above high, linear between', () => {
    expect(normalize(0.5, band)).toBe(0);
    expect(normalize(1, band)).toBe(0);
    expect(normalize(2, band)).toBe(50);
    expect(normalize(3, band)).toBe(100);
    expect(normalize(9, band)).toBe(100);
  });

  it('rejects non-finite values and inverted bands', () => {
    expect(() => normalize(NaN, band)).toThrow();
    expect(() => normalize(1, { low: 2, high: 1 })).toThrow();
  });
});

describe('classify', () => {
  const c = DEFAULT_RISK_CONFIG.classes;
  it.each([
    [0, 'Low'],
    [24.99, 'Low'],
    [25, 'Moderate'],
    [49.99, 'Moderate'],
    [50, 'High'],
    [74.99, 'High'],
    [75, 'Critical'],
    [100, 'Critical'],
  ])('%s → %s', (score, expected) => {
    expect(classify(score, c)).toBe(expected);
  });
});
