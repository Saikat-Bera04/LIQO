import { z } from 'zod';
import { NETWORK } from '../../config/constants.js';
import { coingeckoAuthHeader, coingeckoBaseUrl, env } from '../../config/env.js';
import { AppError } from '../../utils/errors.js';
import { requestJson } from '../../utils/http-client.js';

/*
 * CoinGecko Onchain DEX API (docs.coingecko.com, verified 2026-12-15).
 * Responses are JSON:API; numeric values arrive as strings and any field may be null/missing.
 */

const numLike = z.union([z.string(), z.number()]).nullable().optional();
const relRef = z
  .object({ data: z.object({ id: z.string(), type: z.string() }).nullable().optional() })
  .nullable()
  .optional();

const txCounts = z
  .object({ buys: z.number().nullable().optional(), sells: z.number().nullable().optional() })
  .passthrough();

export const cgPoolSchema = z.object({
  id: z.string(),
  type: z.literal('pool'),
  attributes: z
    .object({
      address: z.string(),
      name: z.string().nullable().optional(),
      base_token_price_usd: numLike,
      quote_token_price_usd: numLike,
      reserve_in_usd: numLike,
      pool_created_at: z.string().nullable().optional(),
      volume_usd: z.record(numLike).nullable().optional(),
      price_change_percentage: z.record(numLike).nullable().optional(),
      transactions: z.record(txCounts.nullable()).nullable().optional(),
    })
    .passthrough(),
  relationships: z
    .object({ base_token: relRef, quote_token: relRef, dex: relRef })
    .passthrough()
    .nullable()
    .optional(),
});

export const cgIncludedSchema = z
  .array(
    z.object({
      id: z.string(),
      type: z.string(),
      attributes: z
        .object({
          address: z.string().nullable().optional(),
          name: z.string().nullable().optional(),
          symbol: z.string().nullable().optional(),
          decimals: z.number().int().nullable().optional(),
        })
        .passthrough(),
    })
  )
  .optional();

export const cgPoolListSchema = z.object({ data: z.array(cgPoolSchema), included: cgIncludedSchema });
export const cgPoolSingleSchema = z.object({ data: cgPoolSchema, included: cgIncludedSchema });

export const cgOhlcvSchema = z.object({
  data: z.object({
    attributes: z.object({ ohlcv_list: z.array(z.array(z.number().nullable())) }),
  }),
});

export const cgTradesSchema = z.object({
  data: z.array(
    z.object({
      id: z.string(),
      attributes: z
        .object({
          tx_hash: z.string(),
          block_timestamp: z.string(),
          kind: z.string().nullable().optional(),
          volume_in_usd: numLike,
        })
        .passthrough(),
    })
  ),
});

export type CgPoolList = z.infer<typeof cgPoolListSchema>;
export type CgPoolSingle = z.infer<typeof cgPoolSingleSchema>;
export type CgPool = z.infer<typeof cgPoolSchema>;
export type CgIncluded = z.infer<typeof cgIncludedSchema>;
export type CgOhlcv = z.infer<typeof cgOhlcvSchema>;
export type CgTrades = z.infer<typeof cgTradesSchema>;

export type OhlcvTimeframe = 'day' | 'hour' | 'minute';
/** Allowed aggregates per timeframe (Demo plan; Pro adds `second`). */
export const OHLCV_AGGREGATES: Record<OhlcvTimeframe, readonly number[]> = {
  day: [1],
  hour: [1, 4, 12],
  minute: [1, 5, 15],
};
export const OHLCV_MAX_LIMIT = 1000;
/** Pages beyond 10 require the Analyst plan; 20 pools per page. */
export const MAX_POOL_PAGE = 10;

const INCLUDE = 'base_token,quote_token,dex';

export const TOKEN_POOL_SORTS = ['h24_volume_usd_desc', 'h24_volume_usd_liquidity_desc', 'h24_tx_count_desc'] as const;
export type TokenPoolSort = (typeof TOKEN_POOL_SORTS)[number];
/**
 * Rank by volume, not CoinGecko's default (liquidity + volume): observed live, the
 * default ranking for USDC returned 19 pools with spoofed multi-billion "liquidity"
 * and 1 real pool. Wash-traded low-liquidity pools that volume ranking surfaces are
 * removed later by the minimum-liquidity filter.
 */
export const DEFAULT_TOKEN_POOL_SORT: TokenPoolSort = 'h24_volume_usd_desc';

export class CoinGeckoClient {
  constructor(private readonly network: string = NETWORK) {}

  private get(path: string, query: Record<string, string | number | undefined>) {
    if (!env.COINGECKO_API_KEY) {
      throw new AppError(503, 'CoinGecko API key is not configured (COINGECKO_API_KEY)', 'COINGECKO_NOT_CONFIGURED');
    }
    const url = new URL(`${coingeckoBaseUrl()}/onchain/networks/${this.network}${path}`);
    for (const [k, v] of Object.entries(query)) if (v !== undefined) url.searchParams.set(k, String(v));
    return { url: url.toString(), headers: { [coingeckoAuthHeader()]: env.COINGECKO_API_KEY } };
  }

  networkPools(page = 1): Promise<CgPoolList> {
    const { url, headers } = this.get('/pools', { include: INCLUDE, page });
    return requestJson({ serviceName: 'CoinGecko', url, headers, schema: cgPoolListSchema, retry: true });
  }

  tokenPools(mint: string, page = 1, sort: TokenPoolSort = DEFAULT_TOKEN_POOL_SORT): Promise<CgPoolList> {
    const { url, headers } = this.get(`/tokens/${mint}/pools`, { include: INCLUDE, page, sort });
    return requestJson({ serviceName: 'CoinGecko', url, headers, schema: cgPoolListSchema, retry: true });
  }

  pool(address: string): Promise<CgPoolSingle> {
    const { url, headers } = this.get(`/pools/${address}`, { include: INCLUDE });
    return requestJson({ serviceName: 'CoinGecko', url, headers, schema: cgPoolSingleSchema, retry: true });
  }

  ohlcv(
    poolAddress: string,
    timeframe: OhlcvTimeframe,
    opts: { aggregate: number; limit: number; currency: 'usd' | 'token'; token?: string; beforeTimestamp?: number }
  ): Promise<CgOhlcv> {
    if (!OHLCV_AGGREGATES[timeframe].includes(opts.aggregate)) {
      throw new AppError(400, `aggregate ${opts.aggregate} is not supported for ${timeframe}`, 'VALIDATION_ERROR');
    }
    const { url, headers } = this.get(`/pools/${poolAddress}/ohlcv/${timeframe}`, {
      aggregate: opts.aggregate,
      limit: Math.min(opts.limit, OHLCV_MAX_LIMIT),
      currency: opts.currency,
      token: opts.token,
      before_timestamp: opts.beforeTimestamp,
    });
    return requestJson({ serviceName: 'CoinGecko', url, headers, schema: cgOhlcvSchema, retry: true });
  }

  /** Without paid-plan cursor params this returns the last ≤300 trades from the past 24h. */
  trades(poolAddress: string): Promise<CgTrades> {
    const { url, headers } = this.get(`/pools/${poolAddress}/trades`, {});
    return requestJson({ serviceName: 'CoinGecko', url, headers, schema: cgTradesSchema, retry: true });
  }
}
