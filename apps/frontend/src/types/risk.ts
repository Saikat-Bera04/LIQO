export type { RiskAssessment, RiskLevel } from '@depthguard/shared-types';
import type { RiskAssessment } from '@depthguard/shared-types';

export interface RiskEvaluationResponse {
  assessment: RiskAssessment;
}

export interface RiskMetricBreakdownItem {
  key: string;
  label: string;
  score: number;
  weightPct: number;
  description: string;
}
