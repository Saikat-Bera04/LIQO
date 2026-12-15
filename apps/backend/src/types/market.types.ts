export interface DataFreshness {
  fetchedAt: string;
  ageMs: number;
  cached: boolean;
  /** Recent activity is the only freshness signal the pool endpoints expose. */
  transactions1h: number | null;
}

/** One pool's view of one token's market, as required by the data contract. */
export interface MarketDataPoint {
  source: 'coingecko-onchain';
  network: string;
  tokenMint: string;
  poolAddress: string;
  priceUsd: string | null;
  liquidityUsd: string | null;
  volume24hUsd: string | null;
  timestamp: string;
  freshness: DataFreshness;
  available: { price: boolean; liquidity: boolean; volume: boolean };
  missingFields: string[];
}

export interface OhlcvCandle {
  timestamp: number; // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface PoolTrade {
  txHash: string;
  blockTimestamp: string;
  kind: 'buy' | 'sell' | null;
  volumeUsd: string | null;
}
