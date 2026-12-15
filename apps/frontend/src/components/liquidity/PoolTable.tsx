import type { NormalizedPool } from '@/types/market';
import { formatAddress, formatPct, formatUsd, toNumber } from '@/lib/format';
import { EmptyState } from '@/components/common/EmptyState';

/**
 * `excluded` maps pool address → the backend's reason for leaving it out of the
 * reference price (e.g. spoofed liquidity, wash trading). Omit to hide the column.
 */
export function PoolTable({ pools, excluded }: { pools: NormalizedPool[]; excluded?: Record<string, string> }) {
  if (pools.length === 0) {
    return (
      <EmptyState
        title="No observed pools"
        description="Pool discovery requires live CoinGecko Onchain pool data from the backend."
      />
    );
  }

  return (
    <div className="liqo-box overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-[#0D0D0C]/10 text-[11px] uppercase tracking-wider text-[#0D0D0C]/55">
          <tr>
            <th className="px-4 py-2.5">DEX</th>
            <th className="px-4 py-2.5">Pool</th>
            <th className="px-4 py-2.5">Pair</th>
            <th className="px-4 py-2.5 text-right">Liquidity</th>
            <th className="px-4 py-2.5 text-right">24h Volume</th>
            <th className="px-4 py-2.5 text-right">24h Change</th>
            <th className="px-4 py-2.5 text-right">24h Txns</th>
            {excluded ? <th className="px-4 py-2.5">Used for Reference Price</th> : null}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#0D0D0C]/10 font-mono tabular-nums">
          {pools.map((pool) => {
            const change = toNumber(pool.priceChange24hPct);
            return (
              <tr key={pool.address} className="hover:bg-white/60">
                <td className="px-4 py-2.5 font-sans font-medium text-[#0D0D0C]">{pool.dex ?? '—'}</td>
                <td className="px-4 py-2.5 text-[#0D0D0C]/60">{formatAddress(pool.address, 5)}</td>
                <td className="px-4 py-2.5 text-[#0D0D0C]">{pool.name ?? '—'}</td>
                <td className="px-4 py-2.5 text-right text-[#0D0D0C]">{formatUsd(toNumber(pool.liquidityUsd))}</td>
                <td className="px-4 py-2.5 text-right text-[#0D0D0C]">{formatUsd(toNumber(pool.volume24hUsd))}</td>
                <td
                  className={`px-4 py-2.5 text-right ${
                    change === null ? 'text-[#0D0D0C]/55' : change >= 0 ? 'text-[#15803d]' : 'text-[#b91c1c]'
                  }`}
                >
                  {formatPct(change)}
                </td>
                <td className="px-4 py-2.5 text-right text-[#0D0D0C]/65">{pool.transactions24h ?? '—'}</td>
                {excluded ? (
                  <td className="px-4 py-2.5 font-sans">
                    {excluded[pool.address] ? (
                      <span className="text-[#b45309]">No: {excluded[pool.address]}</span>
                    ) : (
                      <span className="text-[#15803d]">Yes</span>
                    )}
                  </td>
                ) : null}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
