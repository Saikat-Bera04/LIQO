import type { DataProvenance } from '@/types/market';
import { cn, formatTimestamp } from '@/lib/format';

interface DataFreshnessProps {
  provenance?: DataProvenance | null;
}

const STATUS_STYLES: Record<string, string> = {
  live: 'border-[#15803d]/30 bg-[#15803d]/10 text-[#15803d]',
  cached: 'border-[#b45309]/30 bg-[#b45309]/10 text-[#b45309]',
  simulated: 'border-[#0D0D0C]/20 bg-[#0D0D0C]/5 text-[#0D0D0C]/70',
  unavailable: 'border-[#b91c1c]/30 bg-[#b91c1c]/10 text-[#b91c1c]',
};

export function DataFreshness({ provenance }: DataFreshnessProps) {
  const status = provenance?.status ?? 'unavailable';
  const label = status.toUpperCase();
  const timeText = formatTimestamp(provenance?.fetchedAt);

  return (
    <div className="inline-flex flex-wrap items-center gap-2 text-xs">
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium tracking-wide',
          STATUS_STYLES[status] ?? STATUS_STYLES.unavailable
        )}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
        {label}
      </span>
      <span className="font-mono text-[11px] text-[#0D0D0C]/55 tabular-nums">
        {provenance?.source ?? 'backend'} · {timeText}
      </span>
      {provenance?.stale ? (
        <span className="text-[11px] text-[#b45309]">(Stale)</span>
      ) : null}
    </div>
  );
}
