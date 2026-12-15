import type { TokenAnalyticsResponse, TokenMarketResponse } from '@/types/market';
import { formatPct, formatUsd, toNumber } from '@/lib/format';

interface MarketStatsProps {
  market: TokenMarketResponse | null;
  analytics: TokenAnalyticsResponse | null;
}

export function MarketStats({ market, analytics }: MarketStatsProps) {
  const ref = market?.referencePrice;
  const change = toNumber(analytics?.primaryPool?.priceChange24hPct);
  const changeColor = change === null ? 'text-[#0D0D0C]/55' : change >= 0 ? 'text-[#15803d]' : 'text-[#b91c1c]';

  const items = [
    {
      label: 'Reference Price',
      value: ref?.status === 'ok' ? formatUsd(toNumber(ref.priceUsd)) : '—',
      sub:
        ref?.status === 'ok'
          ? `${ref.poolsUsed.length} pools · ±${ref.dispersionPct.toFixed(2)}% spread`
          : ref
            ? `Insufficient data: ${ref.reason}`
            : 'Liquidity-weighted across pools',
      boxClass: 'liqo-box',
    },
    {
      label: '24h Change',
      value: formatPct(change),
      sub: 'Deepest eligible pool',
      valueClass: changeColor,
      boxClass: 'liqo-box liqo-box-sage',
    },
    {
      label: '24h Volume',
      value: formatUsd(toNumber(market?.summary.volume24hUsd)),
      sub: 'Observed DEX volume',
      boxClass: 'liqo-box liqo-box-rose',
    },
    {
      label: 'Observed Liquidity',
      value: formatUsd(toNumber(market?.summary.observedLiquidityUsd)),
      sub: market ? `${market.summary.eligiblePools} of ${market.summary.poolsReturned} pools eligible` : 'Eligible pools',
      boxClass: 'liqo-box',
    },
  ];

  return (
    <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className={`${item.boxClass} p-4`}>
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#0D0D0C]/55">{item.label}</p>
          <p className={`mt-1.5 text-xl font-semibold tabular-nums ${item.valueClass ?? 'text-[#0D0D0C]'}`}>
            {item.value}
          </p>
          <p className="mt-1 text-[11px] text-[#0D0D0C]/45">{item.sub}</p>
        </div>
      ))}
    </div>
  );
}
