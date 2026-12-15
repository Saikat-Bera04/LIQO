import type { RiskAnalysisResponse } from '@/types/risk';
import { cn } from '@/lib/format';

const CLASS_STYLES: Record<string, string> = {
  Low: 'border-[#15803d]/30 bg-[#15803d]/10 text-[#15803d]',
  Moderate: 'border-[#b45309]/30 bg-[#b45309]/10 text-[#b45309]',
  High: 'border-[#c2410c]/30 bg-[#c2410c]/10 text-[#c2410c]',
  Critical: 'border-[#b91c1c]/30 bg-[#b91c1c]/10 text-[#b91c1c]',
  Indeterminate: 'border-[#0D0D0C]/20 bg-[#0D0D0C]/5 text-[#0D0D0C]/70',
};

export function RiskScore({ analysis }: { analysis: RiskAnalysisResponse | null }) {
  if (!analysis) {
    return (
      <div className="liqo-box p-4 text-xs text-[#0D0D0C]/65">
        Composite risk score will appear after backend evaluation.
      </div>
    );
  }

  const { risk } = analysis;
  const range = risk.scoreRange;
  const ranged = range && range.min !== range.max;

  return (
    <div className="liqo-box liqo-box-rose flex items-center justify-between p-4">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-wider text-[#0D0D0C]/55">
          Composite Execution Risk
        </p>
        <p className="mt-1 font-mono text-2xl font-semibold text-[#0D0D0C] tabular-nums">
          {risk.score ?? '—'} <span className="text-sm text-[#0D0D0C]/45">/ 100</span>
        </p>
        <p className="mt-0.5 text-[11px] text-[#0D0D0C]/55">
          Data: {risk.dataQuality}
          {ranged ? ` · could be ${range.min}–${range.max} with missing inputs` : ''}
        </p>
      </div>
      <span
        className={cn(
          'rounded-full border px-3 py-1 font-mono text-xs font-semibold',
          CLASS_STYLES[risk.classification] ?? CLASS_STYLES.Indeterminate
        )}
      >
        {risk.classification}
        {risk.classification === 'Indeterminate' && risk.atLeast ? ` (≥ ${risk.atLeast})` : ''}
      </span>
    </div>
  );
}
