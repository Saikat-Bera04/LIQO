import type { RiskAssessment, RiskLevel } from '@depthguard/shared-types';
import type { PoolReserveSnapshot } from '../types/domain.js';
import { clamp } from '../utils/errors.js';
import { computeConcentrationScore } from './concentration.js';
import { computeLiquidityRiskScore } from './liquidity.js';
import { computePriceDeviationBps } from './price-deviation.js';
import { estimatePriceImpactBps } from './price-impact.js';
import { computeVolatilityScore } from './volatility.js';

function classifyRiskLevel(score: number): RiskLevel {
  if (score >= 80) return 'CRITICAL';
  if (score >= 60) return 'HIGH';
  if (score >= 35) return 'MODERATE';
  return 'LOW';
}

export function evaluateExecutionRisk(
  snapshot: PoolReserveSnapshot,
  tradeSizeUsd: number
): RiskAssessment {
  const volatilityScore = computeVolatilityScore(snapshot.recentPrices);
  const effectiveDepth = Math.min(snapshot.bidDepth2PctUsd, snapshot.askDepth2PctUsd);
  const liquidityScore = computeLiquidityRiskScore(tradeSizeUsd, effectiveDepth);
  const concentrationScore = computeConcentrationScore(snapshot.topLpSharePct);
  const priceImpactBps = estimatePriceImpactBps(
    tradeSizeUsd,
    snapshot.baseReserveUsd + snapshot.quoteReserveUsd
  );
  const priceDeviationBps = computePriceDeviationBps(
    snapshot.spotPriceUsd,
    snapshot.referencePriceUsd
  );

  const impactScore = clamp(Math.round((priceImpactBps / 300) * 100), 0, 100);
  const deviationScore = clamp(Math.round((priceDeviationBps / 200) * 100), 0, 100);

  const compositeScore = clamp(
    Math.round(
      liquidityScore * 0.35 +
        impactScore * 0.25 +
        volatilityScore * 0.15 +
        concentrationScore * 0.15 +
        deviationScore * 0.1
    ),
    0,
    100
  );

  const warnings: string[] = [];
  if (priceImpactBps > 100) {
    warnings.push(`Estimated price impact is high (${priceImpactBps} bps).`);
  }
  if (priceDeviationBps > 75) {
    warnings.push(`Pool spot deviates ${priceDeviationBps} bps from reference price.`);
  }
  if (concentrationScore >= 60) {
    warnings.push(`High LP concentration (${concentrationScore}%).`);
  }
  if (liquidityScore >= 70) {
    warnings.push('Trade size consumes a large share of 2% depth.');
  }

  return {
    pair: snapshot.pair,
    tradeSizeUsd,
    volatilityScore,
    liquidityScore,
    concentrationScore,
    priceImpactBps,
    priceDeviationBps,
    compositeScore,
    level: classifyRiskLevel(compositeScore),
    warnings,
    recommendedMaxSizeUsd: Math.round(effectiveDepth * 0.25),
  };
}
