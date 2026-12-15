import { clamp } from '../utils/errors.js';

/**
 * Computes liquidity risk score (0..100, higher = thinner liquidity / higher risk)
 * by comparing trade size against available 2% orderbook/AMM depth.
 */
export function computeLiquidityRiskScore(
  tradeSizeUsd: number,
  effectiveDepth2PctUsd: number
): number {
  if (effectiveDepth2PctUsd <= 0) {
    return 100;
  }
  const utilizationRatio = tradeSizeUsd / effectiveDepth2PctUsd;
  // Utilization >= 1.0 (100% of 2% depth) maps to 100 risk
  return clamp(Math.round(utilizationRatio * 100), 0, 100);
}
