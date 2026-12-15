import { clamp } from '../utils/errors.js';

/**
 * Computes LP concentration risk score (0..100) from the top LP's share percentage.
 */
export function computeConcentrationScore(topLpSharePct: number): number {
  return clamp(Math.round(topLpSharePct), 0, 100);
}
