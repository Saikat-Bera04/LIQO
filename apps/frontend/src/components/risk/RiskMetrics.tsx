import type { RiskAssessment } from '@/types/risk';
import { formatUsd } from '@/lib/format';

export function RiskMetrics({ assessment }: { assessment: RiskAssessment | null }) {
  const rows = [
    {
      label: 'Estimated Price Impact',
      value: assessment ? `${assessment.priceImpactBps} bps` : '—',
    },
    {
      label: 'Quote vs Reference Deviation',
      value: assessment ? `${assessment.priceDeviationBps} bps` : '—',
    },
    {
      label: 'LP Concentration Score',
      value: assessment ? `${assessment.concentrationScore} / 100` : '—',
    },
    {
      label: 'Historical Volatility Score',
      value: assessment ? `${assessment.volatilityScore} / 100` : '—',
    },
    {
      label: 'Recommended Max Size',
      value: assessment ? formatUsd(assessment.recommendedMaxSizeUsd) : '—',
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
            <dd className="font-mono font-medium text-[#0D0D0C] tabular-nums">
              {r.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
