import type { RiskComponent } from '../config/constants.js';

export type RiskClass = 'Low' | 'Moderate' | 'High' | 'Critical';

export interface ComponentScore {
  component: RiskComponent;
  weight: number;
  /** Raw metric (ratio / stdev / HHI / percent). null = unavailable. */
  rawValue: number | null;
  /** Normalized 0–100. null = unavailable, never silently zero. */
  score: number | null;
  explanation: string;
  missingReason?: string;
}

export interface RiskResult {
  /** Weighted score over the available components (weights renormalized). null if none available. */
  score: number | null;
  /** Bounds if each missing component were 0 or 100. Equal to score when complete. */
  scoreRange: { min: number; max: number } | null;
  /** Definitive class only when all components are present or the bounds agree. */
  classification: RiskClass | 'Indeterminate';
  /** Class of the lower bound: the risk is at least this. */
  atLeast: RiskClass | null;
  dataQuality: 'complete' | 'partial' | 'insufficient';
  components: ComponentScore[];
  missing: string[];
  warnings: string[];
  disclaimer: string;
}
