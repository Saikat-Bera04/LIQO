import type { PoolDepthMetric } from '@/types/market';
import { formatAddress, formatUsd } from '@/lib/format';
import { EmptyState } from '@/components/common/EmptyState';

export function PoolTable({ pools }: { pools: PoolDepthMetric[] }) {
  if (pools.length === 0) {
    return (
      <EmptyState
        title="No observed pools"
        description="Pool discovery and reserve depth require live CoinGecko Onchain pool feeds."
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
            <th className="px-4 py-2.5 text-right">TVL</th>
            <th className="px-4 py-2.5 text-right">-2% Bid</th>
            <th className="px-4 py-2.5 text-right">+2% Ask</th>
            <th className="px-4 py-2.5 text-right">Conc.</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#0D0D0C]/10 font-mono tabular-nums">
          {pools.map((pool) => (
            <tr key={pool.poolAddress} className="hover:bg-white/60">
              <td className="px-4 py-2.5 font-sans font-medium text-[#0D0D0C]">
                {pool.dex}
              </td>
              <td className="px-4 py-2.5 text-[#0D0D0C]/60">
                {formatAddress(pool.poolAddress, 5)}
              </td>
              <td className="px-4 py-2.5 text-[#0D0D0C]">{pool.pair}</td>
              <td className="px-4 py-2.5 text-right text-[#0D0D0C]">
                {formatUsd(pool.tvlUsd)}
              </td>
              <td className="px-4 py-2.5 text-right text-[#15803d]">
                {formatUsd(pool.bidDepth2PctUsd)}
              </td>
              <td className="px-4 py-2.5 text-right text-[#b91c1c]">
                {formatUsd(pool.askDepth2PctUsd)}
              </td>
              <td className="px-4 py-2.5 text-right text-[#0D0D0C]/65">
                {pool.concentrationScore}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
