import { API_BASE_URL } from '@/lib/format';
import type {
  GuardedQuoteRequest,
  GuardedQuoteResponse,
  MarketSummary,
  PoolDepthMetric,
  RiskAssessment,
  TradeRecord,
} from '@/types';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    throw new Error(`API error (${res.status}) on ${path}`);
  }
  return (await res.json()) as T;
}

export const depthguardApi = {
  getMarkets: () => requestJson<{ markets: MarketSummary[] }>('/markets'),
  getPools: (pair?: string) =>
    requestJson<{ pools: PoolDepthMetric[] }>(
      pair ? `/pools?pair=${encodeURIComponent(pair)}` : '/pools'
    ),
  evaluateRisk: (pair: string, tradeSizeUsd: number, slippageBps = 50) =>
    requestJson<{ assessment: RiskAssessment }>('/risk/evaluate', {
      method: 'POST',
      body: JSON.stringify({ pair, tradeSizeUsd, slippageBps }),
    }),
  createQuote: (payload: GuardedQuoteRequest) =>
    requestJson<{ quote: GuardedQuoteResponse }>('/quotes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getTrades: () => requestJson<{ trades: TradeRecord[] }>('/trades'),
};
