import { Decimal, round, toPositiveDecimal } from '../utils/decimal.js';

export interface PoolShare {
  address: string;
  liquidityUsd: string;
  share: number;
}

export interface ConcentrationResult {
  shares: PoolShare[];
  /** Herfindahl-Hirschman index on 0–1 (1 = all liquidity in one pool). */
  hhi: number;
  poolsUsed: number;
  totalLiquidityUsd: string;
  duplicatesRemoved: number;
  invalidExcluded: number;
}

/**
 * share(i) = liquidity(i) / total; HHI = Σ share(i)².
 * Pools are deduplicated by address so liquidity is never double counted.
 */
export function poolConcentration(
  pools: readonly { address: string; liquidityUsd: string | null }[]
): ConcentrationResult | { missingReason: string } {
  const seen = new Set<string>();
  const valid: { address: string; liquidity: Decimal }[] = [];
  let duplicatesRemoved = 0;
  let invalidExcluded = 0;

  for (const p of pools) {
    if (seen.has(p.address)) {
      duplicatesRemoved++;
      continue;
    }
    seen.add(p.address);
    const liquidity = toPositiveDecimal(p.liquidityUsd);
    if (!liquidity) {
      invalidExcluded++;
      continue;
    }
    valid.push({ address: p.address, liquidity });
  }

  if (valid.length === 0) return { missingReason: 'No pools with valid liquidity' };

  const total = valid.reduce((acc, p) => acc.plus(p.liquidity), new Decimal(0));
  let hhi = new Decimal(0);
  const shares = valid
    .map((p) => {
      const share = p.liquidity.div(total);
      hhi = hhi.plus(share.pow(2));
      return { address: p.address, liquidityUsd: p.liquidity.toString(), share: round(share, 8) };
    })
    .sort((a, b) => b.share - a.share);

  return {
    shares,
    hhi: round(hhi, 8),
    poolsUsed: valid.length,
    totalLiquidityUsd: total.toString(),
    duplicatesRemoved,
    invalidExcluded,
  };
}
