import { Database } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
}

export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <div className="liqo-box flex flex-col items-start gap-2 p-5 text-sm">
      <div className="flex items-center gap-2 text-[#0D0D0C]">
        <Database className="h-4 w-4 text-[#0D0D0C]/60" />
        <span className="font-medium">{title}</span>
      </div>
      <p className="text-xs leading-relaxed text-[#0D0D0C]/65">{description}</p>
    </div>
  );
}
