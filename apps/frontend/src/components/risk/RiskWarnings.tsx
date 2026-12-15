import { AlertCircle } from 'lucide-react';

export function RiskWarnings({ warnings }: { warnings: string[] }) {
  if (warnings.length === 0) return null;

  return (
    <div className="space-y-2 rounded-2xl border border-[#b45309]/30 bg-[#fffbeb]/90 p-3.5 text-xs">
      <div className="flex items-center gap-2 font-medium text-[#b45309]">
        <AlertCircle className="h-4 w-4" />
        <span>Execution Risk Warnings</span>
      </div>
      <ul className="list-disc space-y-1 pl-5 text-[#0D0D0C]/75">
        {warnings.map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>
    </div>
  );
}
