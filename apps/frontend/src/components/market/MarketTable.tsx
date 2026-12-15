import type { MarketSummary } from '@/types';
import { formatUsd } from '@/lib/format';

export function MarketTable({ markets }: { markets: MarketSummary[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/50">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
          <tr>
            <th className="px-4 py-3">Pair</th>
            <th className="px-4 py-3">Price</th>
            <th className="px-4 py-3">24h Volume</th>
            <th className="px-4 py-3">TVL</th>
            <th className="px-4 py-3">Risk</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/70">
          {markets.map((m) => (
            <tr key={m.id} className="hover:bg-slate-800/30">
              <td className="px-4 py-3 font-medium text-white">{m.pair}</td>
              <td className="px-4 py-3">{formatUsd(m.priceUsd)}</td>
              <td className="px-4 py-3">{formatUsd(m.volume24hUsd)}</td>
              <td className="px-4 py-3">{formatUsd(m.tvlUsd)}</td>
              <td className="px-4 py-3">
                <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs text-sky-300">
                  {m.riskLevel} ({m.riskScore})
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
