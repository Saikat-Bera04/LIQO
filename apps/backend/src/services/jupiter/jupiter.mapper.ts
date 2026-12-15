import { QUOTE_MAX_AGE_MS } from '../../config/constants.js';
import type { QuoteSummary, RouteHop } from '../../types/execution.types.js';
import { Decimal } from '../../utils/decimal.js';
import type { JupiterOrder } from './jupiter.client.js';

/** Price impact in percent. Prefers `priceImpact` (percent); falls back to deprecated `priceImpactPct` (fraction). */
export function priceImpactPercent(raw: Partial<Pick<JupiterOrder, 'priceImpact' | 'priceImpactPct'>>): number | null {
  if (typeof raw.priceImpact === 'number' && Number.isFinite(raw.priceImpact)) return raw.priceImpact;
  if (raw.priceImpactPct) {
    try {
      const d = new Decimal(raw.priceImpactPct);
      if (d.isFinite()) return d.mul(100).toNumber();
    } catch {
      /* fall through */
    }
  }
  return null;
}

export function mapRoute(raw: Pick<JupiterOrder, 'routePlan'>): RouteHop[] {
  return raw.routePlan.map((s) => ({
    ammKey: s.swapInfo.ammKey,
    label: s.swapInfo.label ?? 'unknown',
    inputMint: s.swapInfo.inputMint,
    outputMint: s.swapInfo.outputMint,
    inAmount: s.swapInfo.inAmount,
    outAmount: s.swapInfo.outAmount,
    percent: s.percent ?? null,
  }));
}

export function toQuoteSummary(raw: JupiterOrder, fetchedAtMs: number = Date.now()): QuoteSummary {
  return {
    source: 'jupiter-swap-v2',
    requestId: raw.requestId,
    inputMint: raw.inputMint,
    outputMint: raw.outputMint,
    inAmount: raw.inAmount,
    outAmount: raw.outAmount,
    minOutAmount: raw.otherAmountThreshold,
    slippageBps: raw.slippageBps ?? null,
    priceImpactPct: priceImpactPercent(raw),
    inUsdValue: raw.inUsdValue ?? null,
    outUsdValue: raw.outUsdValue ?? null,
    router: raw.router ?? null,
    route: mapRoute(raw),
    fetchedAt: new Date(fetchedAtMs).toISOString(),
    expiresAt: new Date(fetchedAtMs + QUOTE_MAX_AGE_MS).toISOString(),
  };
}
