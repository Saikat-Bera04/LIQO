import { StatCard } from '@/components/dashboard/StatCard';
import { DepthChartPlaceholder } from '@/components/charts/DepthChartPlaceholder';

export default function HomePage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">DepthGuard Overview</h1>
        <p className="mt-1 text-sm text-slate-400">
          Monitor Solana DEX liquidity depth, concentration risk, and execute guarded swaps.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Tracked TVL" value="$107.2M" hint="Across active Solana pools" />
        <StatCard label="24h Volume" value="$466.7M" hint="Aggregated spot volume" />
        <StatCard label="Avg Risk Score" value="29 / 100" hint="Low execution risk" />
      </div>
      <DepthChartPlaceholder />
    </div>
  );
}
