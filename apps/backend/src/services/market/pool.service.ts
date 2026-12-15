import { POOL_ELIGIBILITY } from '../../config/constants.js';
import type { NormalizedPool } from '../../types/pool.types.js';
import { toPositiveDecimal } from '../../utils/decimal.js';
import type { TokenPoolSort } from '../coingecko/coingecko.client.js';
import { coinGeckoService, type CoinGeckoService } from '../coingecko/coingecko.service.js';

export interface ExcludedPool {
  address: string;
  reason: string;
}

export interface EligibilityResult {
  eligible: NormalizedPool[];
  excluded: ExcludedPool[];
}

/**
 * Filters out pools whose data can't be trusted for pricing/liquidity:
 * missing liquidity, too small, inactive (stale), or implausible TVL vs volume.
 */
export function filterEligiblePools(
  pools: readonly NormalizedPool[],
  rules: typeof POOL_ELIGIBILITY = POOL_ELIGIBILITY
): EligibilityResult {
  const eligible: NormalizedPool[] = [];
  const excluded: ExcludedPool[] = [];
  const seen = new Set<string>();

  for (const p of pools) {
    if (seen.has(p.address)) continue;
    seen.add(p.address);

    const liquidity = toPositiveDecimal(p.liquidityUsd);
    const volume = toPositiveDecimal(p.volume24hUsd);
    let reason: string | null = null;

    if (!liquidity) reason = 'liquidity missing';
    else if (liquidity.lt(rules.minLiquidityUsd)) reason = `liquidity below $${rules.minLiquidityUsd}`;
    else if (p.transactions24h === null) reason = '24h transaction count missing (freshness unknown)';
    else if (p.transactions24h < rules.minTransactions24h) reason = `stale: fewer than ${rules.minTransactions24h} swaps in 24h`;
    else if (!volume) reason = '24h volume missing';
    else if (liquidity.div(volume).gt(rules.maxLiquidityToVolumeRatio)) {
      reason = `implausible liquidity: >${rules.maxLiquidityToVolumeRatio}× its 24h volume`;
    }

    if (reason) excluded.push({ address: p.address, reason });
    else eligible.push(p);
  }
  return { eligible, excluded };
}

export function isPairPool(p: NormalizedPool, mintA: string, mintB: string): boolean {
  return (
    (p.baseToken.mint === mintA && p.quoteToken.mint === mintB) ||
    (p.baseToken.mint === mintB && p.quoteToken.mint === mintA)
  );
}

export class PoolService {
  constructor(private readonly cg: CoinGeckoService = coinGeckoService) {}

  tokenPools(mint: string, page = 1, sort?: TokenPoolSort) {
    return this.cg.tokenPools(mint, page, sort);
  }

  pool(address: string) {
    return this.cg.pool(address);
  }

  /**
   * Pools trading exactly this pair, discovered from the first page of each
   * token's pool list (top 20 by 24h volume), deduplicated.
   */
  async pairPools(mintA: string, mintB: string): Promise<{ pools: NormalizedPool[]; fetchedAt: string }> {
    const [a, b] = await Promise.all([this.cg.tokenPools(mintA), this.cg.tokenPools(mintB)]);
    const byAddress = new Map<string, NormalizedPool>();
    for (const p of [...a.value, ...b.value]) if (isPairPool(p, mintA, mintB)) byAddress.set(p.address, p);
    const fetchedAt = a.fetchedAt < b.fetchedAt ? a.fetchedAt : b.fetchedAt; // oldest = conservative
    return { pools: [...byAddress.values()], fetchedAt };
  }
}

export const poolService = new PoolService();
