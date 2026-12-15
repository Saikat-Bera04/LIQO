/**
 * All tunable heuristics live here. These are judgement calls, not
 * statistically validated parameters — change them in one place.
 */

export const NETWORK = 'solana' as const;

export const WSOL_MINT = 'So11111111111111111111111111111111111111112';

export const CACHE_TTL_MS = {
  pools: 30_000, // pool lists / pool detail (liquidity, price)
  ohlcv: 60_000,
  trades: 15_000,
} as const;

/** A Jupiter quote older than this is not offered for authorization. */
export const QUOTE_MAX_AGE_MS = 30_000;

/** How long we remember an issued Jupiter requestId (for duplicate-submit protection). */
export const ORDER_TRACKING_TTL_MS = 5 * 60_000;

/** Which CoinGecko pools are trustworthy enough for reference price / liquidity. */
export const POOL_ELIGIBILITY = {
  /** Pools below this reported liquidity are ignored. */
  minLiquidityUsd: 10_000,
  /** Freshness proxy: minimum swaps in the last 24h (CoinGecko gives no per-pool update time). */
  minTransactions24h: 10,
  /**
   * Plausibility check: reported liquidity / 24h volume above this is treated as
   * unverified (observed live: spoofed pools reporting $1B+ liquidity on ~$1M volume).
   */
  maxLiquidityToVolumeRatio: 50,
} as const;

export const REFERENCE_PRICE = {
  /** Pools whose price is further than this from the median are outliers. */
  outlierThresholdPct: 2,
  /** Fewer eligible pools than this → insufficient_data. */
  minPools: 2,
} as const;

export const VOLATILITY = {
  timeframe: 'hour' as const,
  aggregate: 1,
  /** Number of log returns in the window (needs window + 1 candles). */
  window: 24,
  minReturns: 12,
  /** Hourly candles, market trades 24/7. Used only for the labelled annualized figure. */
  periodsPerYear: 24 * 365,
} as const;

export type RiskComponent = 'liquidityPressure' | 'volatility' | 'concentration' | 'quoteDeviation';

export interface NormalizationBand {
  /** Raw value at or below which the component scores 0. */
  low: number;
  /** Raw value at or above which the component scores 100. */
  high: number;
}

export interface RiskConfig {
  weights: Record<RiskComponent, number>;
  bands: Record<RiskComponent, NormalizationBand>;
  /** Lower bounds of each class on the 0–100 score. */
  classes: { moderate: number; high: number; critical: number };
  /** Components without which no definitive classification is issued. */
  essential: RiskComponent[];
}

export const DEFAULT_RISK_CONFIG: RiskConfig = {
  weights: {
    liquidityPressure: 0.3,
    volatility: 0.25,
    concentration: 0.2,
    quoteDeviation: 0.25,
  },
  bands: {
    liquidityPressure: { low: 0.001, high: 0.05 }, // trade notional / pool liquidity ratio
    volatility: { low: 0.002, high: 0.03 }, // per-period (hourly) stdev of log returns
    concentration: { low: 0.15, high: 1 }, // HHI
    quoteDeviation: { low: 0.1, high: 3 }, // percent
  },
  classes: { moderate: 25, high: 50, critical: 75 },
  essential: ['liquidityPressure', 'quoteDeviation'],
};
