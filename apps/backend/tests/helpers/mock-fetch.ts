import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { vi } from 'vitest';

const FIXTURES = join(import.meta.dirname, '..', 'fixtures');

export function fixture<T = any>(path: string): T {
  return JSON.parse(readFileSync(join(FIXTURES, path), 'utf8')) as T;
}

export const SOL = 'So11111111111111111111111111111111111111112';
export const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
export const ORCA_SOL_USDC = 'Czfq3xZZDmsdGdUyrNLtRhGc47cXcZtLG4crryfu44zE';
export const TX_SIG = '2e4tYWdeynr76xQg2M5hAsVZPN273HjEFwhfkEni1nohX2UouNPXLD6N4J8HRBfAYj4FhFkVfW5stJftqMRbEo7K';
export const TX_OWNER = 'ocPxdsbbzhQtYfyRTB9dhM3SW7UEm8vGVEsMVkmi4yA';

export interface Reply {
  status?: number;
  body: unknown;
  headers?: Record<string, string>;
}

export type Handler = (url: URL, init: RequestInit | undefined, rpcMethod: string | null) => Reply | undefined;

export interface FetchCall {
  url: string;
  method: string;
  headers: Record<string, string>;
  rpcMethod: string | null;
}

const rpc = (result: unknown): Reply => ({ body: { jsonrpc: '2.0', id: 1, result } });

/** Default routes: every upstream answered from recorded fixtures. */
export const defaultHandler: Handler = (url, _init, rpcMethod) => {
  const p = url.pathname;
  if (rpcMethod) {
    switch (rpcMethod) {
      case 'getHealth':
        return rpc('ok');
      case 'getSlot':
        return { body: fixture('rpc/slot.json') };
      case 'getBalance':
        return { body: fixture('rpc/balance.json') };
      case 'getTokenAccountsByOwner':
        return { body: fixture('rpc/token-accounts.json') };
      case 'getSignatureStatuses':
        return { body: fixture('rpc/status.json') };
      case 'getTransaction':
        return { body: fixture('rpc/tx.json') };
    }
  }
  const byVolume = url.searchParams.get('sort') === 'h24_volume_usd_desc';
  if (p.endsWith(`/tokens/${SOL}/pools`)) return { body: fixture(byVolume ? 'coingecko/token-pools-sol-by-volume.json' : 'coingecko/token-pools-sol.json') };
  if (p.endsWith(`/tokens/${USDC}/pools`)) return { body: fixture(byVolume ? 'coingecko/token-pools-usdc-by-volume.json' : 'coingecko/token-pools-usdc.json') };
  if (p.endsWith('/onchain/networks/solana/pools')) return { body: fixture('coingecko/network-pools.json') };
  if (p.includes('/ohlcv/')) return { body: fixture('coingecko/ohlcv-sol-usdc-orca-hour-token.json') };
  if (p.endsWith('/trades')) return { body: fixture('coingecko/trades-sol-usdc-orca.json') };
  if (p.endsWith(`/pools/${ORCA_SOL_USDC}`)) return { body: fixture('coingecko/pool-sol-usdc-orca.json') };
  if (p.endsWith('/swap/v2/order')) {
    return url.searchParams.get('taker')
      ? { body: fixture('jupiter/order-taker-insufficient-funds.json') }
      : { body: fixture('jupiter/order-quote-sol-usdc.json') };
  }
  return undefined;
};

/** Stubs global fetch. Handlers are tried in order; unmatched requests return 404. */
export function mockFetch(...handlers: Handler[]) {
  const calls: FetchCall[] = [];
  const all = [...handlers, defaultHandler];
  const fn = vi.fn(async (input: string | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    let rpcMethod: string | null = null;
    if (init?.body && typeof init.body === 'string') {
      try {
        rpcMethod = (JSON.parse(init.body) as { method?: string }).method ?? null;
      } catch {
        /* not JSON */
      }
    }
    calls.push({ url: url.toString(), method: init?.method ?? 'GET', headers: (init?.headers ?? {}) as Record<string, string>, rpcMethod });
    for (const h of all) {
      const r = h(url, init, rpcMethod);
      if (r) return new Response(JSON.stringify(r.body), { status: r.status ?? 200, headers: { 'content-type': 'application/json', ...r.headers } });
    }
    return new Response(JSON.stringify({ error: 'no fixture' }), { status: 404 });
  });
  vi.stubGlobal('fetch', fn);
  return { calls, fn };
}
