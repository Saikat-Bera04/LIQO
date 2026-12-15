import { DEFAULT_RISK_CONFIG, type RiskComponent, type RiskConfig } from '../config/constants.js';
import type { ComponentScore, RiskResult } from '../types/risk.types.js';
import { classify, normalize } from './risk-normalization.js';

export interface ComponentInput {
  rawValue: number | null;
  explanation: string;
  missingReason?: string;
}

const COMPONENTS: RiskComponent[] = ['liquidityPressure', 'volatility', 'concentration', 'quoteDeviation'];

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * R = Σ wᵢ·sᵢ with sᵢ ∈ [0,100]. Missing components are never treated as zero:
 * the score is computed over available weights, a min/max range shows what the
 * missing inputs could do, and no definitive class is issued unless the range
 * sits in a single class.
 */
export function computeRisk(
  inputs: Record<RiskComponent, ComponentInput>,
  config: RiskConfig = DEFAULT_RISK_CONFIG
): RiskResult {
  const components: ComponentScore[] = COMPONENTS.map((c) => {
    const { rawValue, explanation, missingReason } = inputs[c];
    const available = rawValue !== null && Number.isFinite(rawValue);
    return {
      component: c,
      weight: config.weights[c],
      rawValue: available ? rawValue : null,
      score: available ? round2(normalize(rawValue, config.bands[c])) : null,
      explanation,
      ...(available ? {} : { missingReason: missingReason ?? 'Unavailable' }),
    };
  });

  const present = components.filter((c) => c.score !== null);
  const missing = components.filter((c) => c.score === null).map((c) => c.component);
  const warnings: string[] = [];

  for (const c of present) {
    if (c.score! >= config.classes.critical) warnings.push(`${c.component} is in the critical range (${c.score}/100).`);
  }
  for (const c of components.filter((x) => x.score === null)) {
    warnings.push(`${c.component} unavailable: ${c.missingReason}`);
  }

  const disclaimer =
    'Heuristic score with configurable weights and thresholds; not a statistically validated probability of loss.';

  if (present.length === 0) {
    return {
      score: null,
      scoreRange: null,
      classification: 'Indeterminate',
      atLeast: null,
      dataQuality: 'insufficient',
      components,
      missing,
      warnings,
      disclaimer,
    };
  }

  const presentWeight = present.reduce((a, c) => a + c.weight, 0);
  const totalWeight = components.reduce((a, c) => a + c.weight, 0);
  const weighted = present.reduce((a, c) => a + c.weight * c.score!, 0);
  const missingWeight = totalWeight - presentWeight;

  const score = round2(weighted / presentWeight);
  const min = round2(weighted / totalWeight);
  const max = round2((weighted + missingWeight * 100) / totalWeight);

  const essentialMissing = config.essential.filter((c) => missing.includes(c));
  const dataQuality = missing.length === 0 ? 'complete' : essentialMissing.length > 0 ? 'insufficient' : 'partial';

  const minClass = classify(min, config.classes);
  const maxClass = classify(max, config.classes);
  const classification = minClass === maxClass ? minClass : 'Indeterminate';

  if (classification === 'Indeterminate') {
    warnings.push(
      `Missing inputs (${missing.join(', ')}) leave the score between ${min} and ${max}; risk is at least ${minClass}.`
    );
  }

  return {
    score,
    scoreRange: { min, max },
    classification,
    atLeast: minClass,
    dataQuality,
    components,
    missing,
    warnings,
    disclaimer,
  };
}
