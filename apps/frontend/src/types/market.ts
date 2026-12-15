export type {
  DataProvenance,
  DataStatus,
  MarketSummary,
  PoolDepthMetric,
  TokenInfo,
} from '@depthguard/shared-types';
import type { DataProvenance, MarketSummary, PoolDepthMetric, TokenInfo } from '@depthguard/shared-types';

export interface OhlcvCandle {
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volumeUsd: number;
}

export interface TokenListResponse {
  tokens: TokenInfo[];
}

export interface MarketOverviewResponse {
  markets: MarketSummary[];
  provenance: DataProvenance;
}

export interface PoolListResponse {
  pools: PoolDepthMetric[];
  provenance: DataProvenance;
}
