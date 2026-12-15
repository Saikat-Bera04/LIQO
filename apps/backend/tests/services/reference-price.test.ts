import { describe, expect, it } from 'vitest';
import { mapPools } from '../../src/services/coingecko/coingecko.mapper.js';
import { filterEligiblePools } from '../../src/services/market/pool.service.js';
import { computeReferencePrice } from '../../src/services/market/reference-price.service.js';
import type { NormalizedPool } from '../../src/types/pool.types.js';
import { fixture, SOL, USDC } from '../helpers/mock-fetch.js';

const solPools = (() => {
  const raw = fixture('coingecko/token-pools-sol.json');
  return mapPools(raw.data, raw.included, 'solana', '2026-12-15T09:00:00.000Z');
})();

function pool(address: string, price: string, liquidity: string, overrides: Partial<NormalizedPool> = {}): NormalizedPool {
  return {
    source: 'coingecko-onchain',
    network: 'solana',
    address,
    name: null,
    dex: null,
    baseToken: { mint: SOL, symbol: 'SOL', name: null, decimals: 9 },
    quoteToken: { mint: USDC, symbol: 'USDC', name: null, decimals: 6 },
    baseTokenPriceUsd: price,
    quoteTokenPriceUsd: '1',
    liquidityUsd: liquidity,
    volume24hUsd: liquidity, // turnover 1× → plausible
    priceChange24hPct: null,
    transactions24h: 1000,
    transactions1h: 50,
    poolCreatedAt: null,
    fetchedAt: 't',
    missingFields: [],
    ...overrides,
  };
}

describe('pool eligibility (recorded SOL pools)', () => {
  it('excludes spoofed pools whose reported liquidity dwarfs their volume', () => {
    const { eligible, excluded } = filterEligiblePools(solPools);
    const monero = solPools.filter((p) => p.name?.startsWith('MONERO'));
    expect(monero.length).toBeGreaterThan(0);
    for (const m of monero) {
      expect(excluded.find((e) => e.address === m.address)?.reason).toMatch(/implausible liquidity/);
    }
    // Real SOL/USDC Orca pool survives
    expect(eligible.some((p) => p.address === 'Czfq3xZZDmsdGdUyrNLtRhGc47cXcZtLG4crryfu44zE')).toBe(true);
  });
});

describe('computeReferencePrice', () => {
  it('USDC: volume-ranked discovery yields a price; default ranking is spoof-dominated', () => {
    const load = (f: string) => {
      const raw = fixture(f);
      return mapPools(raw.data, raw.included, 'solana', 't');
    };
    const byVolume = computeReferencePrice(load('coingecko/token-pools-usdc-by-volume.json'), USDC, 't');
    expect(byVolume.status).toBe('ok');
    expect(byVolume.status === 'ok' && Number(byVolume.priceUsd)).toBeCloseTo(1, 2);
    expect(computeReferencePrice(load('coingecko/token-pools-usdc.json'), USDC, 't').status).toBe('insufficient_data');
  });

  it('produces a SOL price from recorded pools, near the SOL/USDC pool prices', () => {
    const ref = computeReferencePrice(solPools, SOL, 't');
    expect(ref.status).toBe('ok');
    if (ref.status !== 'ok') return;
    expect(Number(ref.priceUsd)).toBeGreaterThan(55);
    expect(Number(ref.priceUsd)).toBeLessThan(56.5);
    expect(ref.decimals).toBe(9);
    expect(ref.poolsUsed.reduce((a, p) => a + p.weight, 0)).toBeCloseTo(1, 4);
  });

  it('liquidity-weights eligible pools', () => {
    const ref = computeReferencePrice([pool('a', '100', '300000'), pool('b', '101', '100000')], SOL, 't');
    expect(ref.status === 'ok' && Number(ref.priceUsd)).toBeCloseTo(100.25, 10);
  });

  it('drops outliers measured against the unweighted median', () => {
    const ref = computeReferencePrice(
      [pool('a', '100', '100000'), pool('b', '100.5', '100000'), pool('c', '99.8', '100000'), pool('bad', '130', '400000')],
      SOL,
      't'
    );
    expect(ref.status).toBe('ok');
    if (ref.status !== 'ok') return;
    expect(ref.excluded).toEqual([{ address: 'bad', reason: expect.stringMatching(/outlier/) }]);
    expect(Number(ref.priceUsd)).toBeCloseTo(100.1, 6);
  });

  it('excludes stale (inactive) pools', () => {
    const ref = computeReferencePrice([pool('a', '100', '100000'), pool('stale', '100', '100000', { transactions24h: 0 })], SOL, 't');
    expect(ref.status).toBe('insufficient_data');
    expect(ref.excluded[0]).toEqual({ address: 'stale', reason: expect.stringMatching(/stale/) });
  });

  it('returns insufficient_data instead of manufacturing a price', () => {
    const ref = computeReferencePrice([pool('a', '100', '100000')], SOL, 't');
    expect(ref).toMatchObject({ status: 'insufficient_data', reason: expect.stringMatching(/need 2/) });
    expect(ref).not.toHaveProperty('priceUsd');
  });
});
