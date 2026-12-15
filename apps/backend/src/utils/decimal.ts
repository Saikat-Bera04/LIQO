import { Decimal } from 'decimal.js';

// 40 significant digits is ample for token amounts (u64) and USD prices.
Decimal.set({ precision: 40, rounding: Decimal.ROUND_HALF_EVEN });

export { Decimal };

/** Parses a finite, strictly positive decimal; returns null for anything else. */
export function toPositiveDecimal(value: unknown): Decimal | null {
  const d = parse(value);
  return d && d.gt(0) ? d : null;
}

function parse(value: unknown): Decimal | null {
  if (value instanceof Decimal) return value.isFinite() ? value : null;
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  try {
    const d = new Decimal(value);
    return d.isFinite() ? d : null;
  } catch {
    return null;
  }
}

/** Parses a finite, non-negative decimal; returns null for anything else. */
export function toNonNegativeDecimal(value: unknown): Decimal | null {
  const d = parse(value);
  return d && d.gte(0) ? d : null;
}

/** Converts integer base units to a UI amount using token decimals. */
export function fromBaseUnits(amount: string, decimals: number): Decimal {
  return new Decimal(amount).div(new Decimal(10).pow(decimals));
}

/** Rounds for presentation; computation stays in Decimal. */
export function round(d: Decimal, places = 6): number {
  return d.toDecimalPlaces(places).toNumber();
}
