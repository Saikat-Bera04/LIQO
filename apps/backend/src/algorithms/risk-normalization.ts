import type { NormalizationBand, RiskConfig } from '../config/constants.js';
import type { RiskClass } from '../types/risk.types.js';

/** Linear map: ≤ low → 0, ≥ high → 100. */
export function normalize(value: number, band: NormalizationBand): number {
  if (!Number.isFinite(value)) throw new Error('normalize: value must be finite');
  if (band.high <= band.low) throw new Error('normalize: band.high must exceed band.low');
  if (value <= band.low) return 0;
  if (value >= band.high) return 100;
  return ((value - band.low) / (band.high - band.low)) * 100;
}

export function classify(score: number, classes: RiskConfig['classes']): RiskClass {
  if (score >= classes.critical) return 'Critical';
  if (score >= classes.high) return 'High';
  if (score >= classes.moderate) return 'Moderate';
  return 'Low';
}
