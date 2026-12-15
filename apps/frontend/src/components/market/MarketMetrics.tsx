import type { MarketSummary } from '@/types/market';
import { formatUsd } from '@/lib/format';

export function MarketMetrics({ market }: { market: MarketSummary | null }) {
  const rows = [
    { label: 'Base Token', value: market?.baseToken.symbol ?? '—' },
    { label: 'Quote Token', value: market?.quoteToken.symbol ?? '—' },
    { label: 'Spot Reference', value: formatUsd(market?.priceUsd) },
    { label: '24h Volume', value: formatUsd(market?.volume24hUsd) },
    { label: 'Observed TVL', value: formatUsd(market?.tvlUsd) },
  ];

  return (
    <div className="liqo-box liqo-box-sage p-4">
      <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-[#0D0D0C]/55">
        Market Parameters
      </h2>
      <dl className="divide-y divide-[#0D0D0C]/10 text-xs">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between py-2.5">
            <dt className="text-[#0D0D0C]/60">{row.label}</dt>
            <dd className="font-mono font-medium text-[#0D0D0C] tabular-nums">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
