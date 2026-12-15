import { describe, expect, it } from 'vitest';
import { evaluateExecutionRisk } from '../src/algorithms/risk-engine.js';
import type { PoolReserveSnapshot } from '../src/types/domain.js';

const samplePool: PoolReserveSnapshot = {
  poolAddress: '58oQChx4yWmvKdwLLZzBi4ChoCc2fqCUWBkwMihLYQo2',
  dex: 'Raydium CLMM',
  pair: 'SOL/USDC',
  baseReserveUsd: 10_000_000,
  quoteReserveUsd: 10_000_000,
  bidDepth2PctUsd: 1_000_000,
  askDepth2PctUsd: 950_000,
  topLpSharePct: 20,
  spotPriceUsd: 185,
  referencePriceUsd: 185,
  recentPrices: [184, 184.5, 185, 184.8, 185],
};

describe('evaluateExecutionRisk', () => {
  it('scores small trades relative to deep liquidity as LOW risk', () => {
    const assessment = evaluateExecutionRisk(samplePool, 10_000);
    expect(assessment.level).toBe('LOW');
    expect(assessment.compositeScore).toBeLessThan(35);
    expect(assessment.warnings).toHaveLength(0);
  });

  it('flags oversized trades relative to 2% depth with warnings', () => {
    const assessment = evaluateExecutionRisk(samplePool, 900_000);
    expect(assessment.liquidityScore).toBeGreaterThanOrEqual(70);
    expect(assessment.warnings.length).toBeGreaterThan(0);
  });
});
