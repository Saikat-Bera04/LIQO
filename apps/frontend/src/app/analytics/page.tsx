import { DepthChartPlaceholder } from '@/components/charts/DepthChartPlaceholder';

export default function AnalyticsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Liquidity & Risk Analytics</h1>
        <p className="mt-1 text-sm text-slate-400">
          Inspect 2% bid/ask depth, LP concentration, and historical volatility.
        </p>
      </div>
      <DepthChartPlaceholder />
    </div>
  );
}
