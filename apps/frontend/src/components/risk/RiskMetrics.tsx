import type { RiskAnalysisResponse } from '@/types/risk';
import { formatUsd, toNumber } from '@/lib/format';

const pct = (v: number | null | undefined, digits = 4) => {
  if (v === null || v === undefined) return 'unavailable';
  const min = 10 ** -digits;
  return v !== 0 && Math.abs(v) < min ? `${v < 0 ? '>-' : '<'}${min.toFixed(digits)}%` : `${v.toFixed(digits)}%`;
};

export function RiskMetrics({ analysis }: { analysis: RiskAnalysisResponse | null }) {
  const m = analysis?.metrics;
  const rows = [
    { label: 'Trade Notional (reference price)', value: m ? formatUsd(toNumber(m.tradeNotionalUsd)) : '—' },
    { label: 'Liquidity Pressure (trade / pool liquidity)', value: m ? pct(m.liquidityPressure?.percentage) : '—' },
    { label: 'Jupiter Estimated Price Impact', value: m ? pct(m.priceImpact?.estimatedImpactPct) : '—' },
    { label: 'Quote vs Reference Deviation', value: m ? pct(m.quoteDeviation?.deviationPct) : '—' },
    {
      label: 'Pool Concentration (HHI, 0–1)',
      value: m ? (m.concentration?.hhi?.toFixed(3) ?? 'unavailable') : '—',
    },
    {
      label: `Volatility (σ per ${m?.volatility?.frequency ?? 'period'})`,
      value: m ? pct(m.volatility?.sigma != null ? m.volatility.sigma * 100 : null, 3) : '—',
    },
  ];

  return (
    <div className="liqo-box p-4">
      <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-[#0D0D0C]/55">
        Quantitative Risk Metrics
      </h2>
      <dl className="divide-y divide-[#0D0D0C]/10 text-xs">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between py-2.5">
            <dt className="text-[#0D0D0C]/60">{r.label}</dt>
            <dd className="font-mono font-medium text-[#0D0D0C] tabular-nums">{r.value}</dd>
          </div>
        ))}
      </dl>
      {analysis ? <p className="mt-3 text-[11px] text-[#0D0D0C]/45">{analysis.risk.disclaimer}</p> : null}
    </div>
  );
}
