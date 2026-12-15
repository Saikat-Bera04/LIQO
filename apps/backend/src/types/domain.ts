export interface PoolReserveSnapshot {
  poolAddress: string;
  dex: string;
  pair: string;
  baseReserveUsd: number;
  quoteReserveUsd: number;
  bidDepth2PctUsd: number;
  askDepth2PctUsd: number;
  topLpSharePct: number;
  spotPriceUsd: number;
  referencePriceUsd: number;
  recentPrices: number[];
}
