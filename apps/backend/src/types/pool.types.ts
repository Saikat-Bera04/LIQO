export interface TokenRef {
  mint: string;
  symbol: string | null;
  name: string | null;
  decimals: number | null;
}

/** A CoinGecko Onchain pool normalized into internal form. Decimal values are strings to keep precision. */
export interface NormalizedPool {
  source: 'coingecko-onchain';
  network: string;
  address: string;
  name: string | null;
  dex: string | null;
  baseToken: TokenRef;
  quoteToken: TokenRef;
  baseTokenPriceUsd: string | null;
  quoteTokenPriceUsd: string | null;
  liquidityUsd: string | null;
  volume24hUsd: string | null;
  priceChange24hPct: string | null;
  transactions24h: number | null;
  transactions1h: number | null;
  poolCreatedAt: string | null;
  /** When this backend fetched the data (CoinGecko returns no per-pool update time). */
  fetchedAt: string;
  missingFields: string[];
}
