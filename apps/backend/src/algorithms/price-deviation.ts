import { Decimal, fromBaseUnits, round, toPositiveDecimal } from '../utils/decimal.js';

/** Output tokens per input token implied by a quote. */
export function impliedQuotePrice(
  inAmount: string,
  inDecimals: number,
  outAmount: string,
  outDecimals: number
): Decimal | null {
  const input = fromBaseUnits(inAmount, inDecimals);
  const output = fromBaseUnits(outAmount, outDecimals);
  if (input.lte(0) || output.lte(0)) return null;
  return output.div(input);
}

export interface DeviationResult {
  /** D = |P_quote - P_ref| / P_ref × 100 */
  deviationPct: number;
  /** (P_quote - P_ref) / P_ref × 100; negative = quote gives less than reference. */
  signedDeviationPct: number;
  quotePrice: string;
  referencePrice: string;
}

export function quoteDeviation(
  quotePrice: Decimal.Value | null,
  referencePrice: Decimal.Value | null
): DeviationResult | { missingReason: string } {
  const q = toPositiveDecimal(quotePrice);
  const r = toPositiveDecimal(referencePrice);
  if (!q) return { missingReason: 'Quote price unavailable' };
  if (!r) return { missingReason: 'Reference price unavailable' };
  const signed = q.minus(r).div(r).mul(100);
  return {
    deviationPct: round(signed.abs(), 6),
    signedDeviationPct: round(signed, 6),
    quotePrice: q.toString(),
    referencePrice: r.toSignificantDigits(18).toString(),
  };
}
