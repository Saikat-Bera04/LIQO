import { afterEach, describe, expect, it, vi } from 'vitest';
import { CoinGeckoClient } from '../../src/services/coingecko/coingecko.client.js';
import { mapOhlcv, mapPool, toMarketDataPoint } from '../../src/services/coingecko/coingecko.mapper.js';
import { CoinGeckoService } from '../../src/services/coingecko/coingecko.service.js';
import { fixture, mockFetch, ORCA_SOL_USDC, SOL, USDC } from '../helpers/mock-fetch.js';

afterEach(() => vi.unstubAllGlobals());

describe('CoinGeckoClient (recorded fixtures)', () => {
  it('calls the documented onchain path with the demo auth header', async () => {
    const { calls } = mockFetch();
    const res = await new CoinGeckoClient().tokenPools(SOL);
    expect(res.data).toHaveLength(20);
    const call = calls[0]!;
    expect(call.url).toContain(`https://api.coingecko.com/api/v3/onchain/networks/solana/tokens/${SOL}/pools`);
    expect(call.url).toContain('include=base_token%2Cquote_token%2Cdex');
    expect(call.headers['x-cg-demo-api-key']).toBe('test-key');
    expect(call.url).not.toContain('test-key'); // key in header only
  });

  it('retries a 429 on safe reads, honouring Retry-After', async () => {
    let n = 0;
    const { calls } = mockFetch(() => (n++ === 0 ? { status: 429, body: {}, headers: { 'retry-after': '0' } } : undefined));
    await new CoinGeckoClient().pool(ORCA_SOL_USDC);
    expect(calls).toHaveLength(2);
  });

  it('surfaces upstream auth errors without leaking the key', async () => {
    mockFetch(() => ({ status: 401, body: { status: { error_code: 401, error_message: 'Invalid API key' } } }));
    const err = await new CoinGeckoClient().tokenPools(SOL).catch((e) => e);
    expect(err.code).toBe('UPSTREAM_HTTP_ERROR');
    expect(err.details.upstreamError).toBe('Invalid API key');
    expect(JSON.stringify(err.details)).not.toContain('test-key');
  });

  it('rejects malformed responses', async () => {
    mockFetch(() => ({ body: { data: [{ id: 'x', type: 'pool', attributes: {} }] } }));
    await expect(new CoinGeckoClient().tokenPools(SOL)).rejects.toMatchObject({ code: 'UPSTREAM_MALFORMED_RESPONSE' });
  });

  it('rejects unsupported OHLCV aggregates before calling upstream', () => {
    expect(() => new CoinGeckoClient().ohlcv(ORCA_SOL_USDC, 'hour', { aggregate: 2, limit: 10, currency: 'usd' })).toThrow(/aggregate/);
  });
});

describe('coingecko.mapper', () => {
  const list = fixture('coingecko/token-pools-usdc.json');
  const orca = list.data.find((p: any) => p.attributes.address === ORCA_SOL_USDC);

  it('normalizes a pool and identifies base/quote tokens', () => {
    const pool = mapPool(orca, list.included, 'solana', '2026-12-15T00:00:00.000Z')!;
    expect(pool.baseToken).toMatchObject({ mint: SOL, symbol: 'SOL', decimals: 9 });
    expect(pool.quoteToken).toMatchObject({ mint: USDC, decimals: 6 });
    expect(Number(pool.liquidityUsd)).toBeGreaterThan(1_000_000);
    expect(pool.missingFields).toEqual([]);
  });

  it('flags missing fields instead of assuming them', () => {
    const broken = structuredClone(orca);
    broken.attributes.reserve_in_usd = null;
    delete broken.attributes.volume_usd;
    broken.attributes.base_token_price_usd = '0';
    const pool = mapPool(broken, list.included, 'solana', 't')!;
    expect(pool.liquidityUsd).toBeNull();
    expect(pool.volume24hUsd).toBeNull();
    expect(pool.baseTokenPriceUsd).toBeNull();
    expect(pool.missingFields).toEqual(expect.arrayContaining(['liquidityUsd', 'volume24hUsd', 'baseTokenPriceUsd']));
  });

  it('builds a market data point priced on the requested side', () => {
    const pool = mapPool(orca, list.included, 'solana', new Date().toISOString())!;
    const md = toMarketDataPoint(pool, USDC, false)!;
    expect(md).toMatchObject({ source: 'coingecko-onchain', network: 'solana', tokenMint: USDC, poolAddress: ORCA_SOL_USDC });
    expect(Number(md.priceUsd)).toBeCloseTo(1, 1);
    expect(md.available).toEqual({ price: true, liquidity: true, volume: true });
    expect(toMarketDataPoint(pool, 'Other1111111111111111111111111111111111111', false)).toBeNull();
  });

  it('orders OHLCV oldest → newest and drops malformed rows', () => {
    const raw = fixture('coingecko/ohlcv-sol-usdc-orca-hour-token.json');
    raw.data.attributes.ohlcv_list.push([1, null, 1, 1, 1, 1]);
    const { candles, droppedRows } = mapOhlcv(raw);
    expect(droppedRows).toBe(1);
    expect(candles).toHaveLength(72);
    expect(candles[0]!.timestamp).toBeLessThan(candles.at(-1)!.timestamp);
  });
});

describe('CoinGeckoService', () => {
  it('caches with timestamps', async () => {
    const { calls } = mockFetch();
    const svc = new CoinGeckoService();
    const a = await svc.tokenPools(SOL);
    const b = await svc.tokenPools(SOL);
    expect(a.cached).toBe(false);
    expect(b.cached).toBe(true);
    expect(b.fetchedAt).toBe(a.fetchedAt);
    expect(calls).toHaveLength(1);
  });

  it('maps a 404 pool to NOT_FOUND', async () => {
    mockFetch(() => ({ status: 404, body: { errors: [{ status: '404' }] } }));
    await expect(new CoinGeckoService().pool(ORCA_SOL_USDC)).rejects.toMatchObject({ statusCode: 404, code: 'NOT_FOUND' });
  });
});
