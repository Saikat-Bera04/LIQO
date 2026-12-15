import type { DataFreshness, MarketDataPoint, OhlcvCandle, PoolTrade } from '../../types/market.types.js';
import type { NormalizedPool, TokenRef } from '../../types/pool.types.js';
import { toNonNegativeDecimal, toPositiveDecimal } from '../../utils/decimal.js';
import type { CgIncluded, CgOhlcv, CgPool, CgTrades } from './coingecko.client.js';

/** "solana_<mint>" → "<mint>" */
function stripNetwork(id: string | undefined | null, network: string): string | null {
  if (!id) return null;
  return id.startsWith(`${network}_`) ? id.slice(network.length + 1) : id;
}

function tokenRef(id: string | null | undefined, included: CgIncluded, network: string): TokenRef | null {
  const mint = stripNetwork(id, network);
  if (!mint) return null;
  const inc = included?.find((i) => i.type === 'token' && i.id === id);
  return {
    mint,
    symbol: inc?.attributes.symbol ?? null,
    name: inc?.attributes.name ?? null,
    decimals: inc?.attributes.decimals ?? null,
  };
}

function positiveString(v: unknown): string | null {
  return toPositiveDecimal(v)?.toString() ?? null;
}

function nonNegativeString(v: unknown): string | null {
  return toNonNegativeDecimal(v)?.toString() ?? null;
}

function txTotal(tx: { buys?: number | null; sells?: number | null } | null | undefined): number | null {
  if (!tx || typeof tx.buys !== 'number' || typeof tx.sells !== 'number') return null;
  return tx.buys + tx.sells;
}

export function mapPool(raw: CgPool, included: CgIncluded, network: string, fetchedAt: string): NormalizedPool | null {
  const a = raw.attributes;
  const base = tokenRef(raw.relationships?.base_token?.data?.id, included, network);
  const quote = tokenRef(raw.relationships?.quote_token?.data?.id, included, network);
  if (!base || !quote) return null; // cannot identify the pair — unusable

  const pool: NormalizedPool = {
    source: 'coingecko-onchain',
    network,
    address: a.address,
    name: a.name ?? null,
    dex: raw.relationships?.dex?.data?.id ?? null,
    baseToken: base,
    quoteToken: quote,
    baseTokenPriceUsd: positiveString(a.base_token_price_usd),
    quoteTokenPriceUsd: positiveString(a.quote_token_price_usd),
    liquidityUsd: nonNegativeString(a.reserve_in_usd),
    volume24hUsd: nonNegativeString(a.volume_usd?.h24),
    priceChange24hPct: a.price_change_percentage?.h24 != null ? String(a.price_change_percentage.h24) : null,
    transactions24h: txTotal(a.transactions?.h24),
    transactions1h: txTotal(a.transactions?.h1),
    poolCreatedAt: a.pool_created_at ?? null,
    fetchedAt,
    missingFields: [],
  };
  pool.missingFields = (
    ['baseTokenPriceUsd', 'quoteTokenPriceUsd', 'liquidityUsd', 'volume24hUsd', 'transactions24h'] as const
  ).filter((k) => pool[k] === null);
  return pool;
}

export function mapPools(raw: CgPool[], included: CgIncluded, network: string, fetchedAt: string): NormalizedPool[] {
  return raw.map((p) => mapPool(p, included, network, fetchedAt)).filter((p): p is NormalizedPool => p !== null);
}

/** Price of `mint` in this pool, picking the correct side. null if the pool doesn't contain the mint. */
export function priceForMint(pool: NormalizedPool, mint: string): string | null {
  if (pool.baseToken.mint === mint) return pool.baseTokenPriceUsd;
  if (pool.quoteToken.mint === mint) return pool.quoteTokenPriceUsd;
  return null;
}

export function toMarketDataPoint(pool: NormalizedPool, mint: string, cached: boolean): MarketDataPoint | null {
  if (pool.baseToken.mint !== mint && pool.quoteToken.mint !== mint) return null;
  const priceUsd = priceForMint(pool, mint);
  const freshness: DataFreshness = {
    fetchedAt: pool.fetchedAt,
    ageMs: Math.max(0, Date.now() - Date.parse(pool.fetchedAt)),
    cached,
    transactions1h: pool.transactions1h,
  };
  const available = {
    price: priceUsd !== null,
    liquidity: pool.liquidityUsd !== null,
    volume: pool.volume24hUsd !== null,
  };
  return {
    source: 'coingecko-onchain',
    network: pool.network,
    tokenMint: mint,
    poolAddress: pool.address,
    priceUsd,
    liquidityUsd: pool.liquidityUsd,
    volume24hUsd: pool.volume24hUsd,
    timestamp: pool.fetchedAt,
    freshness,
    available,
    missingFields: Object.entries(available)
      .filter(([, ok]) => !ok)
      .map(([k]) => k),
  };
}

/** Drops malformed rows and returns candles oldest → newest (API returns newest first). */
export function mapOhlcv(raw: CgOhlcv): { candles: OhlcvCandle[]; droppedRows: number } {
  const candles: OhlcvCandle[] = [];
  let droppedRows = 0;
  for (const row of raw.data.attributes.ohlcv_list) {
    const [timestamp, open, high, low, close, volume] = row;
    if ([timestamp, open, high, low, close, volume].some((v) => typeof v !== 'number' || !Number.isFinite(v))) {
      droppedRows++;
      continue;
    }
    candles.push({ timestamp: timestamp!, open: open!, high: high!, low: low!, close: close!, volume: volume! });
  }
  candles.sort((x, y) => x.timestamp - y.timestamp);
  return { candles, droppedRows };
}

export function mapTrades(raw: CgTrades): PoolTrade[] {
  return raw.data.map((t) => ({
    txHash: t.attributes.tx_hash,
    blockTimestamp: t.attributes.block_timestamp,
    kind: t.attributes.kind === 'buy' || t.attributes.kind === 'sell' ? t.attributes.kind : null,
    volumeUsd: nonNegativeString(t.attributes.volume_in_usd),
  }));
}
