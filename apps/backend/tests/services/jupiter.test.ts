import { afterEach, describe, expect, it, vi } from 'vitest';
import { jupiterOrderSchema } from '../../src/services/jupiter/jupiter.client.js';
import { priceImpactPercent, toQuoteSummary } from '../../src/services/jupiter/jupiter.mapper.js';
import { JupiterService } from '../../src/services/jupiter/jupiter.service.js';
import { fixture, mockFetch, SOL, USDC } from '../helpers/mock-fetch.js';

afterEach(() => vi.unstubAllGlobals());

const quoteReq = { inputMint: SOL, outputMint: USDC, amount: '100000000', slippageBps: 50 };

describe('Jupiter Swap API V2 (recorded fixtures)', () => {
  it('maps a live quote: expected/minimum output, route and price impact', async () => {
    const { calls } = mockFetch();
    const q = await new JupiterService().quote(quoteReq);
    expect(calls[0]!.url).toContain('https://api.jup.ag/swap/v2/order?');
    expect(calls[0]!.url).not.toContain('taker');
    expect(q).toMatchObject({ outAmount: '5559737', minOutAmount: '5531938', slippageBps: 50, router: 'metis' });
    expect(q.priceImpactPct).toBeCloseTo(-0.024030735, 8); // `priceImpact` is already percent
    expect(q.route.map((h) => h.label)).toEqual(['Raydium CLMM', 'Quay', '1DEX']);
    expect(Date.parse(q.expiresAt) - Date.parse(q.fetchedAt)).toBe(30_000);
  });

  it('falls back to deprecated priceImpactPct (fraction) ×100', () => {
    const raw = jupiterOrderSchema.parse({ ...fixture<Record<string, unknown>>('jupiter/order-quote-sol-usdc.json'), priceImpact: undefined });
    expect(priceImpactPercent(raw)).toBeCloseTo(-0.024030735, 8);
    expect(toQuoteSummary({ ...raw, priceImpactPct: null }).priceImpactPct).toBeNull();
  });

  it('rejects identical mints without calling upstream', async () => {
    const { calls } = mockFetch();
    await expect(new JupiterService().quote({ ...quoteReq, outputMint: SOL })).rejects.toMatchObject({ statusCode: 400 });
    expect(calls).toHaveLength(0);
  });

  it('rejects a response that does not match the request', async () => {
    mockFetch();
    await expect(new JupiterService().quote({ ...quoteReq, amount: '5' })).rejects.toMatchObject({ code: 'UPSTREAM_MISMATCH' });
  });

  it('turns an unbuildable order (live: insufficient funds) into a 422', async () => {
    mockFetch();
    const fx = fixture('jupiter/order-taker-insufficient-funds.json');
    await expect(new JupiterService().order({ ...quoteReq, taker: fx.taker })).rejects.toMatchObject({
      statusCode: 422,
      code: 'ORDER_NOT_BUILDABLE',
      message: 'Insufficient funds',
      details: { jupiterErrorCode: 1 },
    });
  });

  it('returns the unsigned transaction and block-height expiry for a buildable order (synthetic fixture)', async () => {
    const fx = fixture('jupiter/order-taker-synthetic-buildable.json');
    mockFetch((u) => (u.pathname.endsWith('/order') ? { body: fx } : undefined));
    const o = await new JupiterService().order({ ...quoteReq, taker: fx.taker });
    expect(o.transaction).toBe(fx.transaction);
    expect(o.lastValidBlockHeight).toBe('459000000');
    expect(o.requestId).toBe(fx.requestId);
  });

  it('surfaces upstream 400 errors (live: same mint)', async () => {
    mockFetch(() => ({ status: 400, body: fixture('jupiter/order-error-same-mint.json') }));
    const err = await new JupiterService().quote(quoteReq).catch((e) => e);
    expect(err.details.upstreamError).toBe('inputMint cannot be same as outputMint');
  });

  it('never retries /execute', async () => {
    const { calls } = mockFetch(() => ({ status: 500, body: { error: 'boom' } }));
    await expect(new JupiterService().execute('AAAA', 'req')).rejects.toMatchObject({ statusCode: 502 });
    expect(calls).toHaveLength(1);
  });

  it('maps the live /execute decode error', async () => {
    mockFetch(() => ({ status: 400, body: fixture('jupiter/execute-error-decode.json') }));
    await expect(new JupiterService().execute('AAAA', 'req')).rejects.toMatchObject({
      statusCode: 422,
      details: { upstreamError: 'Failed to decode signed transaction' },
    });
  });
});
