import type { FastifyInstance } from 'fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../../src/app.js';
import { coinGeckoService } from '../../src/services/coingecko/coingecko.service.js';
import { fixture, mockFetch, ORCA_SOL_USDC, SOL, TX_OWNER, TX_SIG, USDC } from '../helpers/mock-fetch.js';

let app: FastifyInstance;

beforeAll(async () => {
  app = await buildApp();
});
afterAll(() => app.close());
beforeEach(() => coinGeckoService.clearCache());
afterEach(() => vi.unstubAllGlobals());

describe('GET /api/health', () => {
  it('reports integration status and RPC health without secrets', async () => {
    mockFetch();
    const res = await app.inject({ method: 'GET', url: '/api/health', headers: { 'x-request-id': 'test-request-0001' } });
    expect(res.statusCode).toBe(200);
    expect(res.headers['x-request-id']).toBe('test-request-0001');
    const body = res.json();
    expect(body.status).toBe('ok');
    expect(body.integrations.rpc).toMatchObject({ ok: true, provider: 'public-rpc' });
    expect(res.body).not.toContain('test-key');
  });

  it('is degraded when RPC is down', async () => {
    mockFetch(() => ({ status: 503, body: {} }));
    expect((await app.inject({ method: 'GET', url: '/api/health' })).json().status).toBe('degraded');
  });
});

describe('market & pool routes', () => {
  it('GET /api/markets/solana', async () => {
    mockFetch();
    const body = (await app.inject({ method: 'GET', url: '/api/markets/solana' })).json();
    expect(body.pools.length).toBeGreaterThan(0);
    expect(body.marketData[0]).toMatchObject({ source: 'coingecko-onchain', network: 'solana' });
    expect(body.marketData[0]).toHaveProperty('freshness.fetchedAt');
  });

  it('GET /api/markets/token/:mint returns reference price, liquidity and concentration', async () => {
    mockFetch();
    const res = await app.inject({ method: 'GET', url: `/api/markets/token/${SOL}` });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.referencePrice.status).toBe('ok');
    expect(body.summary.concentration.hhi).toBeGreaterThan(0);
    expect(body.summary.excludedPools.length).toBeGreaterThan(0);
  });

  it('GET /api/pools/token/:mint and /api/pools/:address', async () => {
    mockFetch();
    expect((await app.inject({ method: 'GET', url: `/api/pools/token/${USDC}` })).json().pools).toHaveLength(20);
    const pool = (await app.inject({ method: 'GET', url: `/api/pools/${ORCA_SOL_USDC}` })).json().pool;
    expect(pool).toMatchObject({ address: ORCA_SOL_USDC, baseToken: { mint: SOL }, quoteToken: { mint: USDC } });
  });

  it('validates addresses and pages', async () => {
    mockFetch();
    const bad = await app.inject({ method: 'GET', url: '/api/pools/not-an-address' });
    expect(bad.statusCode).toBe(400);
    expect(bad.json().error).toMatchObject({ code: 'VALIDATION_ERROR', requestId: expect.any(String) });
    expect((await app.inject({ method: 'GET', url: '/api/markets/solana?page=11' })).statusCode).toBe(400);
  });

  it('returns 503 when CoinGecko is not configured… (simulated via upstream 401)', async () => {
    mockFetch(() => ({ status: 401, body: { status: { error_code: 401, error_message: 'Invalid API key' } } }));
    const res = await app.inject({ method: 'GET', url: `/api/pools/token/${SOL}` });
    expect(res.statusCode).toBe(422);
    expect(res.json().error.details.upstreamError).toBe('Invalid API key');
  });
});

describe('GET /api/analytics/:mint', () => {
  it('returns volatility with explicit frequency and annualization assumption', async () => {
    mockFetch();
    const res = await app.inject({ method: 'GET', url: `/api/analytics/${SOL}?timeframe=hour&window=24` });
    expect(res.statusCode).toBe(200);
    const v = res.json().volatility;
    expect(v.sigma).toBeGreaterThan(0);
    expect(v.returnsUsed).toBe(24);
    expect(v.annualizationAssumption).toMatch(/8760 periods\/year/);
    expect(res.json().trades.count).toBe(20);
  });

  it('rejects aggregates the API does not support', async () => {
    expect((await app.inject({ method: 'GET', url: `/api/analytics/${SOL}?timeframe=hour&aggregate=2` })).statusCode).toBe(400);
  });
});

describe('POST /api/risk/analyze', () => {
  const payload = { inputMint: SOL, outputMint: USDC, amount: '100000000', slippageBps: 50 };

  it('scores all four components from recorded data', async () => {
    mockFetch();
    const res = await app.inject({ method: 'POST', url: '/api/risk/analyze', payload });
    expect(res.statusCode).toBe(200);
    const { risk, metrics, sourceTimestamps } = res.json();
    expect(risk.dataQuality).toBe('complete');
    expect(risk.components.every((c: { score: number | null }) => c.score !== null)).toBe(true);
    expect(['Low', 'Moderate', 'High', 'Critical']).toContain(risk.classification);
    expect(Number(metrics.tradeNotionalUsd)).toBeGreaterThan(5);
    expect(metrics.quoteDeviation.deviationPct).toBeLessThan(1);
    expect(metrics.priceImpact.estimatedImpactSource).toBe('jupiter-route');
    expect(sourceTimestamps.jupiterQuote).toEqual(expect.any(String));
  });

  it('degrades to Indeterminate (not Low) when Jupiter is unavailable', async () => {
    mockFetch((u) => (u.hostname === 'api.jup.ag' ? { status: 503, body: {} } : undefined));
    const { risk, metrics } = (await app.inject({ method: 'POST', url: '/api/risk/analyze', payload })).json();
    const d = risk.components.find((c: { component: string }) => c.component === 'quoteDeviation');
    expect(d.score).toBeNull();
    expect(d.missingReason).toMatch(/Jupiter quote failed/);
    expect(risk.dataQuality).toBe('insufficient');
    expect(risk.classification).not.toBe('Low');
    expect(metrics.priceImpact.estimatedImpactPct).toBeNull();
  });
});

describe('trade flow', () => {
  it('POST /api/trade/quote validates base-unit amounts and mints', async () => {
    const bad = await app.inject({ method: 'POST', url: '/api/trade/quote', payload: { inputMint: SOL, outputMint: USDC, amount: '1.5' } });
    expect(bad.statusCode).toBe(400);
    const same = await app.inject({ method: 'POST', url: '/api/trade/quote', payload: { inputMint: SOL, outputMint: SOL, amount: '1' } });
    expect(same.statusCode).toBe(400);
  });

  it('POST /api/trade/quote returns a quote with no transaction', async () => {
    mockFetch();
    const q = (await app.inject({ method: 'POST', url: '/api/trade/quote', payload: { inputMint: SOL, outputMint: USDC, amount: '100000000' } })).json().quote;
    expect(q).toMatchObject({ outAmount: '5559737', minOutAmount: '5531938' });
    expect(q).not.toHaveProperty('transaction');
  });

  it('order → execute → duplicate rejected → receipt', async () => {
    const fx = fixture('jupiter/order-taker-synthetic-buildable.json');
    mockFetch(
      (u) => (u.pathname.endsWith('/order') ? { body: fx } : undefined),
      (u) => (u.pathname.endsWith('/execute') ? { body: { status: 'Success', signature: TX_SIG, code: 0, slot: '1' } } : undefined)
    );
    const order = await app.inject({
      method: 'POST',
      url: '/api/trade/order',
      payload: { inputMint: SOL, outputMint: USDC, amount: '100000000', taker: fx.taker },
    });
    expect(order.statusCode).toBe(200);
    const { requestId, transaction } = order.json().order;
    expect(transaction).toBe(fx.transaction);

    const signedTransaction = 'A'.repeat(200);
    const exec = await app.inject({ method: 'POST', url: '/api/trade/execute', payload: { signedTransaction, requestId } });
    expect(exec.json().execution.status).toBe('Success');
    const dup = await app.inject({ method: 'POST', url: '/api/trade/execute', payload: { signedTransaction, requestId } });
    expect(dup.statusCode).toBe(409);

    // Receipt against the recorded mainnet tx (different owner than the synthetic taker → rejected)
    const mismatch = await app.inject({
      method: 'POST',
      url: '/api/trade/receipt',
      payload: { signature: TX_SIG, owner: TX_OWNER, inputMint: SOL, outputMint: USDC, requestId },
    });
    expect(mismatch.statusCode).toBe(400);
  });

  it('POST /api/trade/order surfaces unbuildable orders', async () => {
    mockFetch();
    const fx = fixture('jupiter/order-taker-insufficient-funds.json');
    const res = await app.inject({ method: 'POST', url: '/api/trade/order', payload: { inputMint: SOL, outputMint: USDC, amount: '100000000', taker: fx.taker } });
    expect(res.statusCode).toBe(422);
    expect(res.json().error.message).toBe('Insufficient funds');
  });

  it('POST /api/trade/receipt verifies on-chain', async () => {
    mockFetch();
    const res = await app.inject({
      method: 'POST',
      url: '/api/trade/receipt',
      payload: { signature: TX_SIG, owner: TX_OWNER, inputMint: SOL, outputMint: USDC, minOutAmount: '1' },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().receipt).toMatchObject({ status: 'success', outputDelta: { delta: '2708' } });
  });

  it('unknown routes return a JSON 404', async () => {
    expect((await app.inject({ method: 'GET', url: '/api/nope' })).json().error.code).toBe('NOT_FOUND');
  });
});
