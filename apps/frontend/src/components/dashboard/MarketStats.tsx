import type { MarketSummary } from '@/types/market';
import { formatPct, formatUsd } from '@/lib/format';

interface MarketStatsProps {
  market: MarketSummary | null;
}

export function MarketStats({ market }: MarketStatsProps) {
  const change = market?.change24hPct;
  const changeColor =
    change === undefined || change === null
      ? 'text-[#0D0D0C]/55'
      : change >= 0
        ? 'text-[#15803d]'
        : 'text-[#b91c1c]';

  const items = [
    {
      label: 'Reference Price',
      value: formatUsd(market?.priceUsd),
      sub: 'Market aggregate',
      boxClass: 'liqo-box',
    },
    {
      label: '24h Change',
      value: formatPct(market?.change24hPct),
      sub: 'Spot movement',
      valueClass: changeColor,
      boxClass: 'liqo-box liqo-box-sage',
    },
    {
      label: '24h Volume',
      value: formatUsd(market?.volume24hUsd),
      sub: 'Observed DEX volume',
      boxClass: 'liqo-box liqo-box-rose',
    },
    {
      label: 'Observed Pool TVL',
      value: formatUsd(market?.tvlUsd),
      sub: 'Aggregated liquidity',
      boxClass: 'liqo-box',
    },
  ];

  return (
    <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className={`${item.boxClass} p-4`}>
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#0D0D0C]/55">
            {item.label}
          </p>
          <p
            className={`mt-1.5 text-xl font-semibold tabular-nums ${
              item.valueClass ?? 'text-[#0D0D0C]'
            }`}
          >
            {item.value}
          </p>
          <p className="mt-1 text-[11px] text-[#0D0D0C]/45">{item.sub}</p>
        </div>
      ))}
    </div>
  );
}
