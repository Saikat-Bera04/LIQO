import { REFERENCE_PRICE } from '../../config/constants.js';
import type { NormalizedPool } from '../../types/pool.types.js';
import { Decimal, round, toPositiveDecimal } from '../../utils/decimal.js';
import { coinGeckoService, type CoinGeckoService } from '../coingecko/coingecko.service.js';
import { priceForMint } from '../coingecko/coingecko.mapper.js';
import { filterEligiblePools, type ExcludedPool } from './pool.service.js';

export interface ReferencePriceOk {
  status: 'ok';
  mint: string;
  priceUsd: string;
  method: 'liquidity-weighted mean of eligible pools after median outlier filter';
  poolsUsed: { address: string; priceUsd: string; liquidityUsd: string; weight: number }[];
  excluded: ExcludedPool[];
  medianPriceUsd: string;
  dispersionPct: number;
  fetchedAt: string;
  /** Token decimals as reported by CoinGecko for this mint, if any pool included it. */
  decimals: number | null;
  symbol: string | null;
}

export interface ReferencePriceInsufficient {
  status: 'insufficient_data';
  mint: string;
  reason: string;
  excluded: ExcludedPool[];
  fetchedAt: string;
  decimals: number | null;
  symbol: string | null;
}

export type ReferencePrice = ReferencePriceOk | ReferencePriceInsufficient;

function median(values: Decimal[]): Decimal {
  const s = [...values].sort((a, b) => a.comparedTo(b));
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : s[mid - 1]!.plus(s[mid]!).div(2);
}

/**
 * Builds a reference price from CoinGecko pools without manufacturing one:
 * eligibility/freshness filter → unweighted median → drop outliers →
 * liquidity-weighted mean. Unweighted median is used for the outlier test so a
 * single pool with inflated reported liquidity cannot define "normal".
 */
export function computeReferencePrice(
  pools: readonly NormalizedPool[],
  mint: string,
  fetchedAt: string,
  opts: { outlierThresholdPct: number; minPools: number } = REFERENCE_PRICE
): ReferencePrice {
  const token = pools.flatMap((p) => [p.baseToken, p.quoteToken]).find((t) => t.mint === mint);
  const meta = { decimals: token?.decimals ?? null, symbol: token?.symbol ?? null };

  const containing = pools.filter((p) => p.baseToken.mint === mint || p.quoteToken.mint === mint);
  const { eligible, excluded } = filterEligiblePools(containing);

  const priced: { pool: NormalizedPool; price: Decimal; liquidity: Decimal }[] = [];
  for (const pool of eligible) {
    const price = toPositiveDecimal(priceForMint(pool, mint));
    if (!price) {
      excluded.push({ address: pool.address, reason: 'price for this token missing or invalid' });
      continue;
    }
    priced.push({ pool, price, liquidity: new Decimal(pool.liquidityUsd!) });
  }

  if (priced.length < opts.minPools) {
    return {
      status: 'insufficient_data',
      mint,
      reason: `${priced.length} trustworthy pool(s) after filtering; need ${opts.minPools}`,
      excluded,
      fetchedAt,
      ...meta,
    };
  }

  const med = median(priced.map((p) => p.price));
  const kept = priced.filter((p) => {
    const devPct = p.price.minus(med).abs().div(med).mul(100);
    if (devPct.gt(opts.outlierThresholdPct)) {
      excluded.push({ address: p.pool.address, reason: `outlier: ${round(devPct, 3)}% from median` });
      return false;
    }
    return true;
  });

  if (kept.length < opts.minPools) {
    return {
      status: 'insufficient_data',
      mint,
      reason: `${kept.length} pool(s) left after outlier removal; need ${opts.minPools}`,
      excluded,
      fetchedAt,
      ...meta,
    };
  }

  const totalLiq = kept.reduce((a, p) => a.plus(p.liquidity), new Decimal(0));
  const price = kept.reduce((a, p) => a.plus(p.price.mul(p.liquidity)), new Decimal(0)).div(totalLiq);
  const prices = kept.map((p) => p.price);
  const max = prices.reduce((a, b) => Decimal.max(a, b));
  const min = prices.reduce((a, b) => Decimal.min(a, b));

  return {
    status: 'ok',
    mint,
    priceUsd: price.toSignificantDigits(18).toString(),
    method: 'liquidity-weighted mean of eligible pools after median outlier filter',
    poolsUsed: kept.map((p) => ({
      address: p.pool.address,
      priceUsd: p.price.toString(),
      liquidityUsd: p.liquidity.toString(),
      weight: round(p.liquidity.div(totalLiq), 6),
    })),
    excluded,
    medianPriceUsd: med.toString(),
    dispersionPct: round(max.minus(min).div(price).mul(100), 4),
    fetchedAt,
    ...meta,
  };
}

export class ReferencePriceService {
  constructor(private readonly cg: CoinGeckoService = coinGeckoService) {}

  async forMint(mint: string): Promise<ReferencePrice> {
    const { value, fetchedAt } = await this.cg.tokenPools(mint);
    return computeReferencePrice(value, mint, fetchedAt);
  }
}

export const referencePriceService = new ReferencePriceService();
