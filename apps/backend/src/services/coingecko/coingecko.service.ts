import { CACHE_TTL_MS, NETWORK } from '../../config/constants.js';
import type { OhlcvCandle, PoolTrade } from '../../types/market.types.js';
import type { NormalizedPool } from '../../types/pool.types.js';
import { TtlCache, type Cached } from '../../utils/cache.js';
import { AppError } from '../../utils/errors.js';
import {
  CoinGeckoClient,
  DEFAULT_TOKEN_POOL_SORT,
  MAX_POOL_PAGE,
  type OhlcvTimeframe,
  type TokenPoolSort,
} from './coingecko.client.js';
import { mapOhlcv, mapPool, mapPools, mapTrades } from './coingecko.mapper.js';

export class CoinGeckoService {
  private readonly cache = new TtlCache();

  constructor(
    private readonly client = new CoinGeckoClient(),
    readonly network: string = NETWORK
  ) {}

  networkPools(page = 1): Promise<Cached<NormalizedPool[]>> {
    assertPage(page);
    return this.cache.getOrLoad(`net:${page}`, CACHE_TTL_MS.pools, async () => {
      const raw = await this.client.networkPools(page);
      return mapPools(raw.data, raw.included, this.network, new Date().toISOString());
    });
  }

  tokenPools(mint: string, page = 1, sort: TokenPoolSort = DEFAULT_TOKEN_POOL_SORT): Promise<Cached<NormalizedPool[]>> {
    assertPage(page);
    return this.cache.getOrLoad(`tok:${mint}:${page}:${sort}`, CACHE_TTL_MS.pools, async () => {
      const raw = await this.client.tokenPools(mint, page, sort);
      return mapPools(raw.data, raw.included, this.network, new Date().toISOString());
    });
  }

  pool(address: string): Promise<Cached<NormalizedPool>> {
    return this.cache.getOrLoad(`pool:${address}`, CACHE_TTL_MS.pools, async () => {
      const raw = await this.client.pool(address).catch(rethrowNotFound(`Pool ${address} not found`));
      const pool = mapPool(raw.data, raw.included, this.network, new Date().toISOString());
      if (!pool) throw new AppError(502, 'CoinGecko pool is missing base/quote token identifiers', 'UPSTREAM_INCOMPLETE');
      return pool;
    });
  }

  ohlcv(
    poolAddress: string,
    timeframe: OhlcvTimeframe,
    opts: { aggregate: number; limit: number; currency: 'usd' | 'token'; token?: string }
  ): Promise<Cached<{ candles: OhlcvCandle[]; droppedRows: number }>> {
    const key = `ohlcv:${poolAddress}:${timeframe}:${opts.aggregate}:${opts.limit}:${opts.currency}:${opts.token ?? 'base'}`;
    return this.cache.getOrLoad(key, CACHE_TTL_MS.ohlcv, async () =>
      mapOhlcv(await this.client.ohlcv(poolAddress, timeframe, opts))
    );
  }

  trades(poolAddress: string): Promise<Cached<PoolTrade[]>> {
    return this.cache.getOrLoad(`trades:${poolAddress}`, CACHE_TTL_MS.trades, async () =>
      mapTrades(await this.client.trades(poolAddress))
    );
  }

  clearCache(): void {
    this.cache.clear();
  }
}

function assertPage(page: number): void {
  if (!Number.isInteger(page) || page < 1 || page > MAX_POOL_PAGE) {
    throw new AppError(400, `page must be an integer 1–${MAX_POOL_PAGE}`, 'VALIDATION_ERROR');
  }
}

function rethrowNotFound(message: string) {
  return (err: unknown): never => {
    if (err instanceof AppError && (err.details as { upstreamStatus?: number } | undefined)?.upstreamStatus === 404) {
      throw new AppError(404, message, 'NOT_FOUND');
    }
    throw err;
  };
}

export const coinGeckoService = new CoinGeckoService();
