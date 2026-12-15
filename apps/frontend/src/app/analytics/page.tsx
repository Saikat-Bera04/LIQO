'use client';

import { DataFreshness } from '@/components/common/DataFreshness';
import { LiquidityDistribution } from '@/components/liquidity/LiquidityDistribution';
import { PoolComparison } from '@/components/liquidity/PoolComparison';
import { RiskBreakdown } from '@/components/risk/RiskBreakdown';
import { RiskMetrics } from '@/components/risk/RiskMetrics';
import { RiskScore } from '@/components/risk/RiskScore';
import { RiskWarnings } from '@/components/risk/RiskWarnings';
import { usePoolData } from '@/hooks/usePoolData';
import { useRiskAnalysis } from '@/hooks/useRiskAnalysis';

export default function AnalyticsPage() {
  const { pools, provenance } = usePoolData();
  const { assessment, loading, error, evaluate } = useRiskAnalysis();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#0D0D0C]">
            Quantitative Liquidity &amp; Risk Analytics
          </h1>
          <p className="text-xs text-[#0D0D0C]/60">
            HHI concentration, pool share distribution, historical volatility, and execution risk weights.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <DataFreshness provenance={provenance} />
          <button
            type="button"
            disabled={loading}
            onClick={() => void evaluate('SOL/USDC', 25_000, 50)}
            className="rounded-full border border-[#0D0D0C] bg-[#0D0D0C] px-4 py-1.5 text-xs font-medium text-[#FBF6EF] transition hover:bg-transparent hover:text-[#0D0D0C] disabled:opacity-50"
          >
            {loading ? 'Evaluating…' : 'Evaluate Risk ($25k SOL/USDC)'}
          </button>
        </div>
      </div>

      {error ? (
        <p className="rounded-2xl border border-[#b91c1c]/30 bg-[#fef2f2] px-4 py-3 text-xs text-[#b91c1c]">
          {error}
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <RiskScore assessment={assessment} />
        <RiskMetrics assessment={assessment} />
      </div>

      {assessment?.warnings ? <RiskWarnings warnings={assessment.warnings} /> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <LiquidityDistribution pools={pools} />
        <PoolComparison pools={pools} />
      </div>

      <RiskBreakdown assessment={assessment} />

      <div className="liqo-box liqo-box-sage p-4 text-xs text-[#0D0D0C]/70">
        <h2 className="mb-1.5 font-semibold uppercase tracking-wider text-[#0D0D0C]">
          Methodology
        </h2>
        <p className="leading-relaxed">
          All quantitative risk scores are computed exclusively by the Fastify backend: Liquidity Pressure (35%), Estimated Price Impact (25%), Historical Volatility (15%), LP Concentration (15%), and Quote-to-Reference Price Deviation (10%).
        </p>
      </div>
    </div>
  );
}
