import { Loader2 } from 'lucide-react';

interface LoadingStateProps {
  label?: string;
}

export function LoadingState({ label = 'Loading market data…' }: LoadingStateProps) {
  return (
    <div className="liqo-box flex items-center gap-2.5 px-4 py-6 text-sm text-[#0D0D0C]/65">
      <Loader2 className="h-4 w-4 animate-spin text-[#0D0D0C]" />
      <span>{label}</span>
    </div>
  );
}
