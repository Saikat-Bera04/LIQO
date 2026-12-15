'use client';

import { useEffect, useState } from 'react';
import { DataFreshness } from '@/components/common/DataFreshness';
import { LiquidityDistribution } from '@/components/liquidity/LiquidityDistribution';
import { PoolComparison } from '@/components/liquidity/PoolComparison';
import { RiskBreakdown } from '@/components/risk/RiskBreakdown';
import { RiskMetrics } from '@/components/risk/RiskMetrics';
import { RiskScore } from '@/components/risk/RiskScore';
import { RiskWarnings } from '@/components/risk/RiskWarnings';
import { TokenSelector } from '@/components/dashboard/TokenSelector';
import { useMarketData, useTokenMarket } from '@/hooks/useMarketData';
import { usePoolData } from '@/hooks/usePoolData';
import { useRiskAnalysis } from '@/hooks/useRiskAnalysis';
import { decimalToBaseUnits } from '@/lib/format';
import { DEFAULT_QUOTE_MINT } from '@/lib/constants';
import { useMarketStore } from '@/stores/market.store';

export default function AnalyticsPage() {
  const { tokens } = useMarketData();
  const { selectedBaseMint } = useMarketStore();
  const { pools, provenance } = usePoolData(selectedBaseMint);
  const { analytics } = useTokenMarket(selectedBaseMint);
  const { analysis, loading, error, evaluate } = useRiskAnalysis();
  const [amount, setAmount] = useState('100');

  const base = tokens.find((t) => t.mint === selectedBaseMint);
  // Evaluate selling the selected token into USDC (or USDC into SOL when USDC is selected).
  const quoteMint = selectedBaseMint === DEFAULT_QUOTE_MINT ? tokens[0]!.mint : DEFAULT_QUOTE_MINT;
  const quoteToken = tokens.find((t) => t.mint === quoteMint);
  const baseUnits = base ? decimalToBaseUnits(amount, base.decimals) : null;
  // Evaluate on open and whenever the token or amount changes (debounced while typing).
  useEffect(() => {
    if (!baseUnits) return;
    const t = setTimeout(() => {
      void evaluate({ inputMint: selectedBaseMint, outputMint: quoteMint, amount: baseUnits, slippageBps: 50 });
    }, 500);
    return () => clearTimeout(t);
  }, [baseUnits, evaluate, quoteMint, selectedBaseMint]);

  const poolNames = Object.fromEntries(pools.map((p) => [p.address, `${p.dex ?? '?'} ${p.name ?? ''}`.trim()]));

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
          <TokenSelector tokens={tokens} />
          <DataFreshness provenance={provenance} />
          <input
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-label="Trade amount"
            className="w-24 rounded-full border border-[#0D0D0C]/15 bg-white px-3 py-1.5 font-mono text-xs text-[#0D0D0C] outline-none focus:border-[#0D0D0C]"
          />
          <button
            type="button"
            disabled={loading || !baseUnits}
            onClick={() =>
              baseUnits &&
              void evaluate({ inputMint: selectedBaseMint, outputMint: quoteMint, amount: baseUnits, slippageBps: 50 })
            }
            className="rounded-full border border-[#0D0D0C] bg-[#0D0D0C] px-4 py-1.5 text-xs font-medium text-[#FBF6EF] transition hover:bg-transparent hover:text-[#0D0D0C] disabled:opacity-50"
          >
            {loading ? 'Evaluating…' : `Re-evaluate ${amount || '0'} ${base?.symbol ?? ''} → ${quoteToken?.symbol ?? ''}`}
          </button>
        </div>
      </div>

      {error ? (
        <p className="rounded-2xl border border-[#b91c1c]/30 bg-[#fef2f2] px-4 py-3 text-xs text-[#b91c1c]">{error}</p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <RiskScore analysis={analysis} />
        <RiskMetrics analysis={analysis} />
      </div>

      {analysis ? <RiskWarnings warnings={[...analysis.risk.warnings, ...analysis.risk.missing]} /> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <LiquidityDistribution concentration={analytics?.concentration ?? null} poolNames={poolNames} />
        <PoolComparison pools={pools} />
      </div>

      <RiskBreakdown analysis={analysis} />

      <div className="liqo-box liqo-box-sage p-4 text-xs text-[#0D0D0C]/70">
        <h2 className="mb-1.5 font-semibold uppercase tracking-wider text-[#0D0D0C]">Methodology</h2>
        <p className="leading-relaxed">
          All risk scores are computed by the backend: Liquidity Pressure (30%), Historical Volatility (25%), Pool
          Concentration (20%) and Quote-to-Reference Price Deviation (25%). Missing inputs are never scored as zero;
          the result then shows a score range and is marked Indeterminate when that range spans several classes.
        </p>
      </div>
    </div>
  );
}
