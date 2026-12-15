export type RiskLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';

export type TradeStatus = 'PENDING' | 'FINALIZED' | 'CANCELLED' | 'FAILED';

export interface TokenInfo {
  mint: string;
  symbol: string;
  name: string;
  decimals: number;
  priceUsd?: number;
}

export interface MarketSummary {
  id: string;
  pair: string;
  baseToken: TokenInfo;
  quoteToken: TokenInfo;
  priceUsd: number;
  change24hPct: number;
  volume24hUsd: number;
  tvlUsd: number;
  riskLevel: RiskLevel;
  riskScore: number;
}

export interface PoolDepthMetric {
  poolAddress: string;
  dex: string;
  pair: string;
  tvlUsd: number;
  bidDepth2PctUsd: number;
  askDepth2PctUsd: number;
  concentrationScore: number;
  updatedAt: string;
}

export interface RiskAssessment {
  pair: string;
  tradeSizeUsd: number;
  volatilityScore: number;
  liquidityScore: number;
  concentrationScore: number;
  priceImpactBps: number;
  priceDeviationBps: number;
  compositeScore: number;
  level: RiskLevel;
  warnings: string[];
  recommendedMaxSizeUsd: number;
}

export interface GuardedQuoteRequest {
  inputMint: string;
  outputMint: string;
  amount: string;
  slippageBps: number;
}

export interface GuardedQuoteResponse {
  quoteId: string;
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  estimatedPriceImpactBps: number;
  riskAssessment: RiskAssessment;
  expiresAt: string;
}

export interface TradeRecord {
  id: string;
  trader: string;
  inputMint: string;
  outputMint: string;
  inAmount: string;
  minOutAmount: string;
  actualOutAmount?: string;
  status: TradeStatus;
  txSignature?: string;
  createdAt: string;
  updatedAt: string;
}

export interface HealthResponse {
  status: 'ok' | 'degraded';
  service: string;
  timestamp: string;
}
