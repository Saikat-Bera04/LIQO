'use client';

import { TradePanel } from '@/components/trading/TradePanel';
import { RiskScore } from '@/components/risk/RiskScore';
import { RiskMetrics } from '@/components/risk/RiskMetrics';
import { RiskWarnings } from '@/components/risk/RiskWarnings';
import { useMarketData } from '@/hooks/useMarketData';
import { useQuoteStore } from '@/stores/trade.store';

export default function ExecutePage() {
  const { tokens } = useMarketData();
  const { quote } = useQuoteStore();
  const assessment = quote?.riskAssessment ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#0D0D0C]">
          Guarded Execution Terminal
        </h1>
        <p className="text-xs text-[#0D0D0C]/60">
          Inspect executable Jupiter quotes, reference deviation, and risk warnings before authorizing Phantom to sign.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <TradePanel tokens={tokens} />
        </div>
        <div className="space-y-4 xl:col-span-5">
          <RiskScore assessment={assessment} />
          <RiskMetrics assessment={assessment} />
          {assessment?.warnings ? (
            <RiskWarnings warnings={assessment.warnings} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
