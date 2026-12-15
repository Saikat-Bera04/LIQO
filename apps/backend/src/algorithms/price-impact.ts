/**
 * Keeps three different quantities apart instead of inferring impact from TVL:
 *  1. estimated impact      — what the executable Jupiter route reports
 *  2. quote-to-reference    — executable price vs independent CoinGecko reference
 *  3. realized execution    — on-chain output vs quoted output (after the trade)
 */
export interface PriceImpactReport {
  estimatedImpactPct: number | null;
  estimatedImpactSource: 'jupiter-route' | null;
  quoteToReferenceDeviationPct: number | null;
  realizedExecutionDeviationPct: number | null;
  tradeNotionalUsd: number | null;
  missing: string[];
  notes: string[];
}

export function buildPriceImpactReport(input: {
  jupiterPriceImpactPct: number | null;
  quoteToReferenceSignedPct: number | null;
  realizedExecutionDeviationPct?: number | null;
  tradeNotionalUsd: number | null;
}): PriceImpactReport {
  const missing: string[] = [];
  const notes: string[] = [];

  if (input.jupiterPriceImpactPct === null) missing.push('estimatedImpact: Jupiter did not supply price impact for this route');
  if (input.quoteToReferenceSignedPct === null) missing.push('quoteToReferenceDeviation: reference price or quote price unavailable');
  if (input.realizedExecutionDeviationPct == null) {
    notes.push('Realized execution deviation is only known after the transaction lands (POST /api/trade/receipt).');
  }
  if (input.tradeNotionalUsd === null) missing.push('tradeNotionalUsd: input token reference price unavailable');

  if (input.jupiterPriceImpactPct !== null && input.quoteToReferenceSignedPct !== null) {
    notes.push('Quote-to-reference deviation includes route fees and reference-price noise, not only impact.');
  }

  return {
    estimatedImpactPct: input.jupiterPriceImpactPct,
    estimatedImpactSource: input.jupiterPriceImpactPct !== null ? 'jupiter-route' : null,
    quoteToReferenceDeviationPct: input.quoteToReferenceSignedPct,
    realizedExecutionDeviationPct: input.realizedExecutionDeviationPct ?? null,
    tradeNotionalUsd: input.tradeNotionalUsd,
    missing,
    notes,
  };
}
