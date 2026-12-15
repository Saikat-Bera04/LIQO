import { describe, expect, it } from 'vitest';
import { computeRisk, type ComponentInput } from '../../src/algorithms/risk-engine.js';

const present = (rawValue: number): ComponentInput => ({ rawValue, explanation: 'test' });
const missing: ComponentInput = { rawValue: null, explanation: 'test', missingReason: 'not available' };

describe('computeRisk', () => {
  it('R = 0.30L + 0.25V + 0.20C + 0.25D on normalized components', () => {
    // Each raw value sits at the midpoint of its default band → every component scores 50.
    const r = computeRisk({
      liquidityPressure: present(0.0255),
      volatility: present(0.016),
      concentration: present(0.575),
      quoteDeviation: present(1.55),
    });
    expect(r.components.map((c) => c.score)).toEqual([50, 50, 50, 50]);
    expect(r.score).toBe(50);
    expect(r.classification).toBe('High');
    expect(r.dataQuality).toBe('complete');
    expect(r.scoreRange).toEqual({ min: 50, max: 50 });
  });

  it('weights components unequally', () => {
    // L=100, others 0 → 30
    const r = computeRisk({
      liquidityPressure: present(1),
      volatility: present(0),
      concentration: present(0),
      quoteDeviation: present(0),
    });
    expect(r.score).toBe(30);
    expect(r.classification).toBe('Moderate');
  });

  it('never treats a missing essential input as zero and refuses a definitive Low', () => {
    const r = computeRisk({
      liquidityPressure: present(0),
      volatility: present(0),
      concentration: present(0),
      quoteDeviation: missing,
    });
    const d = r.components.find((c) => c.component === 'quoteDeviation')!;
    expect(d.score).toBeNull();
    expect(d.missingReason).toBe('not available');
    expect(r.classification).toBe('Indeterminate');
    expect(r.atLeast).toBe('Low');
    expect(r.dataQuality).toBe('insufficient');
    expect(r.scoreRange).toEqual({ min: 0, max: 25 });
    expect(r.missing).toEqual(['quoteDeviation']);
  });

  it('still classifies when missing inputs cannot change the class', () => {
    const r = computeRisk({
      liquidityPressure: present(1),
      volatility: missing,
      concentration: present(1),
      quoteDeviation: present(10),
    });
    expect(r.scoreRange).toEqual({ min: 75, max: 100 });
    expect(r.classification).toBe('Critical');
    expect(r.dataQuality).toBe('partial');
  });

  it('returns no score when nothing is available', () => {
    const r = computeRisk({ liquidityPressure: missing, volatility: missing, concentration: missing, quoteDeviation: missing });
    expect(r.score).toBeNull();
    expect(r.classification).toBe('Indeterminate');
    expect(r.warnings).toHaveLength(4);
  });
});
