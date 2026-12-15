import type { TokenAnalyticsResponse } from '@/types/market';
import { formatUsd, toNumber } from '@/lib/format';

/** Unsigned percentage: a standard deviation has no direction. */
const sigmaPct = (v: number) => `${(v * 100).toFixed(2)}%`;

export function MarketMetrics({ analytics }: { analytics: TokenAnalyticsResponse | null }) {
  const pool = analytics?.primaryPool ?? null;
  const vol = analytics?.volatility;
  const rows = [
    { label: 'Deepest Pool', value: pool ? `${pool.dex ?? '?'} · ${pool.name ?? ''}` : '—' },
    { label: 'Pool Liquidity', value: formatUsd(toNumber(pool?.liquidityUsd)) },
    { label: 'Pool 24h Volume', value: formatUsd(toNumber(pool?.volume24hUsd)) },
    {
      label: `Volatility (σ per ${vol?.frequency ?? 'period'})`,
      value: vol?.sigma != null ? sigmaPct(vol.sigma) : vol?.missingReason ? 'unavailable' : '—',
    },
    { label: 'Annualized σ (24/7 assumption)', value: vol?.annualized != null ? sigmaPct(vol.annualized) : '—' },
    { label: 'Pool Concentration (HHI)', value: analytics?.concentration.hhi?.toFixed(3) ?? '—' },
  ];

  return (
    <div className="liqo-box liqo-box-sage p-4">
      <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-[#0D0D0C]/55">Market Parameters</h2>
      <dl className="divide-y divide-[#0D0D0C]/10 text-xs">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-3 py-2.5">
            <dt className="text-[#0D0D0C]/60">{row.label}</dt>
            <dd className="truncate font-mono font-medium text-[#0D0D0C] tabular-nums">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
