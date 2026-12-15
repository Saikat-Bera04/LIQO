import { poolConcentration } from '../../algorithms/pool-concentration.js';
import type { MarketDataPoint } from '../../types/market.types.js';
import { Decimal } from '../../utils/decimal.js';
import { coinGeckoService, type CoinGeckoService } from '../coingecko/coingecko.service.js';
import { toMarketDataPoint } from '../coingecko/coingecko.mapper.js';
import { filterEligiblePools } from './pool.service.js';
import { computeReferencePrice } from './reference-price.service.js';

export class MarketService {
  constructor(private readonly cg: CoinGeckoService = coinGeckoService) {}

  /** Top Solana pools (CoinGecko's default ranking), with a market-data point for each pool's base token. */
  async solanaMarkets(page = 1) {
    const { value: pools, fetchedAt, cached } = await this.cg.networkPools(page);
    return {
      network: this.cg.network,
      page,
      fetchedAt,
      cached,
      pools,
      marketData: pools
        .map((p) => toMarketDataPoint(p, p.baseToken.mint, cached))
        .filter((m): m is MarketDataPoint => m !== null),
    };
  }

  /** Market view of a single token across its top pools. */
  async tokenMarket(mint: string, page = 1) {
    const { value: pools, fetchedAt, cached } = await this.cg.tokenPools(mint, page);
    const marketData = pools
      .map((p) => toMarketDataPoint(p, mint, cached))
      .filter((m): m is MarketDataPoint => m !== null);

    const { eligible, excluded } = filterEligiblePools(pools);
    const totalLiquidity = eligible.reduce((a, p) => a.plus(p.liquidityUsd!), new Decimal(0));
    const totalVolume = eligible.reduce((a, p) => a.plus(p.volume24hUsd!), new Decimal(0));

    return {
      network: this.cg.network,
      mint,
      fetchedAt,
      cached,
      referencePrice: computeReferencePrice(pools, mint, fetchedAt),
      summary: {
        poolsReturned: pools.length,
        eligiblePools: eligible.length,
        observedLiquidityUsd: eligible.length ? totalLiquidity.toString() : null,
        volume24hUsd: eligible.length ? totalVolume.toString() : null,
        concentration: poolConcentration(eligible),
        excludedPools: excluded,
        coverageNote: `Based on page ${page} of CoinGecko's pool list ranked by 24h volume (≤20 pools).`,
      },
      marketData,
    };
  }
}

export const marketService = new MarketService();
