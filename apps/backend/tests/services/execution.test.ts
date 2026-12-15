import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExecutionService } from '../../src/services/execution/execution.service.js';
import { fixture, mockFetch, SOL, USDC } from '../helpers/mock-fetch.js';

afterEach(() => vi.unstubAllGlobals());

const fx = fixture('jupiter/order-taker-synthetic-buildable.json');
const orderReq = { inputMint: SOL, outputMint: USDC, amount: '100000000', slippageBps: 50, taker: fx.taker };
const buildable = (u: URL) => (u.pathname.endsWith('/order') ? { body: fx } : undefined);

describe('ExecutionService duplicate-submission protection', () => {
  it('relays a signed transaction once per requestId', async () => {
    const { calls } = mockFetch(buildable, (u) =>
      u.pathname.endsWith('/execute') ? { body: { status: 'Success', signature: 'sig', code: 0, slot: '1' } } : undefined
    );
    const svc = new ExecutionService();
    const order = await svc.createOrder(orderReq);
    const first = await svc.execute('signed', order.requestId);
    expect(first).toMatchObject({ status: 'Success', signature: 'sig' });
    expect(first.note).toMatch(/Verify on-chain/);
    await expect(svc.execute('signed', order.requestId)).rejects.toMatchObject({ statusCode: 409, code: 'DUPLICATE_SUBMISSION' });
    expect(calls.filter((c) => c.url.endsWith('/execute'))).toHaveLength(1);
  });

  it('refuses requestIds it did not issue', async () => {
    mockFetch();
    await expect(new ExecutionService().execute('signed', 'unknown')).rejects.toMatchObject({ statusCode: 404 });
  });

  it('allows retry after a definitive rejection, blocks after an ambiguous failure', async () => {
    let mode: 'reject' | 'timeout' = 'reject';
    mockFetch(buildable, (u) =>
      u.pathname.endsWith('/execute')
        ? mode === 'reject'
          ? { status: 400, body: { code: -2, error: 'Failed to decode signed transaction' } }
          : { status: 503, body: {} }
        : undefined
    );
    const svc = new ExecutionService();
    const { requestId } = await svc.createOrder(orderReq);
    await expect(svc.execute('bad', requestId)).rejects.toMatchObject({ statusCode: 422 });
    mode = 'timeout';
    await expect(svc.execute('signed', requestId)).rejects.toMatchObject({ statusCode: 502 });
    await expect(svc.execute('signed', requestId)).rejects.toMatchObject({ code: 'SUBMISSION_OUTCOME_UNKNOWN' });
  });
});
