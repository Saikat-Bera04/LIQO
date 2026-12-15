import type { RiskAssessment } from '@/types/risk';
import { cn } from '@/lib/format';

const LEVEL_STYLES: Record<string, string> = {
  LOW: 'border-[#15803d]/30 bg-[#15803d]/10 text-[#15803d]',
  MODERATE: 'border-[#b45309]/30 bg-[#b45309]/10 text-[#b45309]',
  HIGH: 'border-[#c2410c]/30 bg-[#c2410c]/10 text-[#c2410c]',
  CRITICAL: 'border-[#b91c1c]/30 bg-[#b91c1c]/10 text-[#b91c1c]',
};

export function RiskScore({ assessment }: { assessment: RiskAssessment | null }) {
  if (!assessment) {
    return (
      <div className="liqo-box p-4 text-xs text-[#0D0D0C]/65">
        Composite risk score will appear after backend evaluation.
      </div>
    );
  }

  return (
    <div className="liqo-box liqo-box-rose flex items-center justify-between p-4">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-wider text-[#0D0D0C]/55">
          Composite Execution Risk
        </p>
        <p className="mt-1 font-mono text-2xl font-semibold text-[#0D0D0C] tabular-nums">
          {assessment.compositeScore}{' '}
          <span className="text-sm text-[#0D0D0C]/45">/ 100</span>
        </p>
      </div>
      <span
        className={cn(
          'rounded-full border px-3 py-1 font-mono text-xs font-semibold',
          LEVEL_STYLES[assessment.level] ?? LEVEL_STYLES.MODERATE
        )}
      >
        {assessment.level}
      </span>
    </div>
  );
}
