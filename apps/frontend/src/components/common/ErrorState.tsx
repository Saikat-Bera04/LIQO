import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Data unavailable',
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-2xl border border-[#b91c1c]/30 bg-[#fef2f2]/90 p-4 text-sm"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#b91c1c]" />
        <div className="space-y-1">
          <p className="font-medium text-[#0D0D0C]">{title}</p>
          <p className="text-xs text-[#0D0D0C]/70">{message}</p>
        </div>
      </div>
      {onRetry ? (
        <div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#0D0D0C]/20 bg-white px-3.5 py-1.5 text-xs font-medium text-[#0D0D0C] transition hover:border-[#0D0D0C]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      ) : null}
    </div>
  );
}
