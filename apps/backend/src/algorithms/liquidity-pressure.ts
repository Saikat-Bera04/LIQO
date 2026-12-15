import { Decimal, round, toNonNegativeDecimal, toPositiveDecimal } from '../utils/decimal.js';

export type Confidence = 'high' | 'medium' | 'low';

export interface LiquidityPressureResult {
  ratio: number;
  percentage: number;
  interpretation: string;
  confidence: Confidence;
  dataTimestamp: string;
  poolsObserved: number;
  note: string;
}

/**
 * LP = trade_notional_usd / observed_pool_liquidity_usd.
 * A size-vs-depth ratio, NOT a price impact: reported TVL says nothing about
 * how that liquidity is distributed across the price curve.
 */
export function liquidityPressure(input: {
  tradeNotionalUsd: Decimal.Value;
  observedLiquidityUsd: Decimal.Value | null;
  poolsObserved: number;
  dataTimestamp: string;
}): LiquidityPressureResult | { missingReason: string } {
  const notional = toNonNegativeDecimal(input.tradeNotionalUsd);
  if (!notional) return { missingReason: 'Trade notional (USD) is unavailable' };
  const liquidity = toPositiveDecimal(input.observedLiquidityUsd);
  if (!liquidity || input.poolsObserved === 0) {
    return { missingReason: 'No eligible pool liquidity observed for this pair' };
  }
  const ratio = notional.div(liquidity);
  const pct = ratio.mul(100);
  return {
    ratio: round(ratio, 8),
    percentage: round(pct, 6),
    interpretation: interpret(pct.toNumber()),
    confidence: input.poolsObserved >= 3 ? 'high' : input.poolsObserved === 2 ? 'medium' : 'low',
    dataTimestamp: input.dataTimestamp,
    poolsObserved: input.poolsObserved,
    note: 'Trade size relative to reported pool liquidity; not an estimate of price impact.',
  };
}

function interpret(pct: number): string {
  if (pct < 0.1) return 'Negligible relative to observed liquidity';
  if (pct < 1) return 'Small relative to observed liquidity';
  if (pct < 5) return 'Material share of observed liquidity';
  return 'Large share of observed liquidity — expect significant slippage';
}
