import type { MarketSummary, PoolDepthMetric } from '@depthguard/shared-types';
import type { PoolReserveSnapshot } from '../../types/domain.js';

const MOCK_MARKETS: MarketSummary[] = [
  {
    id: 'sol-usdc',
    pair: 'SOL/USDC',
    baseToken: {
      mint: 'So11111111111111111111111111111111111111112',
      symbol: 'SOL',
      name: 'Solana',
      decimals: 9,
      priceUsd: 185.4,
    },
    quoteToken: {
      mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
      symbol: 'USDC',
      name: 'USD Coin',
      decimals: 6,
      priceUsd: 1,
    },
    priceUsd: 185.4,
    change24hPct: 3.12,
    volume24hUsd: 428_500_000,
    tvlUsd: 92_400_000,
    riskLevel: 'LOW',
    riskScore: 18,
  },
  {
    id: 'jup-usdc',
    pair: 'JUP/USDC',
    baseToken: {
      mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
      symbol: 'JUP',
      name: 'Jupiter',
      decimals: 6,
      priceUsd: 1.12,
    },
    quoteToken: {
      mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
      symbol: 'USDC',
      name: 'USD Coin',
      decimals: 6,
      priceUsd: 1,
    },
    priceUsd: 1.12,
    change24hPct: -1.45,
    volume24hUsd: 38_200_000,
    tvlUsd: 14_800_000,
    riskLevel: 'MODERATE',
    riskScore: 41,
  },
];

const MOCK_POOLS: PoolReserveSnapshot[] = [
  {
    poolAddress: '58oQChx4yWmvKdwLLZzBi4ChoCc2fqCUWBkwMihLYQo2',
    dex: 'Raydium CLMM',
    pair: 'SOL/USDC',
    baseReserveUsd: 46_200_000,
    quoteReserveUsd: 46_200_000,
    bidDepth2PctUsd: 4_850_000,
    askDepth2PctUsd: 4_720_000,
    topLpSharePct: 19,
    spotPriceUsd: 185.4,
    referencePriceUsd: 185.35,
    recentPrices: [182.1, 183.0, 184.5, 184.2, 185.4],
  },
  {
    poolAddress: 'C1MgLojNLWBKADvu9BHdtgzz1oZX4dZ5zGdGcgvvW8Wz',
    dex: 'Orca Whirlpool',
    pair: 'JUP/USDC',
    baseReserveUsd: 7_400_000,
    quoteReserveUsd: 7_400_000,
    bidDepth2PctUsd: 620_000,
    askDepth2PctUsd: 590_000,
    topLpSharePct: 38,
    spotPriceUsd: 1.12,
    referencePriceUsd: 1.118,
    recentPrices: [1.14, 1.13, 1.11, 1.125, 1.12],
  },
];

export class MarketService {
  getMarkets(): MarketSummary[] {
    return MOCK_MARKETS;
  }

  getMarketByPair(pair: string): MarketSummary | undefined {
    return MOCK_MARKETS.find((m) => m.pair.toLowerCase() === pair.toLowerCase());
  }

  getPoolSnapshots(pair?: string): PoolReserveSnapshot[] {
    if (!pair) return MOCK_POOLS;
    return MOCK_POOLS.filter((p) => p.pair.toLowerCase() === pair.toLowerCase());
  }

  getPoolDepthMetrics(pair?: string): PoolDepthMetric[] {
    return this.getPoolSnapshots(pair).map((p) => ({
      poolAddress: p.poolAddress,
      dex: p.dex,
      pair: p.pair,
      tvlUsd: p.baseReserveUsd + p.quoteReserveUsd,
      bidDepth2PctUsd: p.bidDepth2PctUsd,
      askDepth2PctUsd: p.askDepth2PctUsd,
      concentrationScore: p.topLpSharePct,
      updatedAt: new Date().toISOString(),
    }));
  }
}

export const marketService = new MarketService();
