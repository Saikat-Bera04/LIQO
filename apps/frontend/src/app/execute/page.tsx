'use client';

import { TradePanel } from '@/components/trading/TradePanel';
import { RiskScore } from '@/components/risk/RiskScore';
import { RiskMetrics } from '@/components/risk/RiskMetrics';
import { RiskWarnings } from '@/components/risk/RiskWarnings';
import { NETWORKS } from '@/lib/networks';
import { useNetworkStore } from '@/stores/network.store';
import { useQuoteStore } from '@/stores/trade.store';

export default function ExecutePage() {
  const cluster = useNetworkStore((s) => s.cluster);
  const tokens = NETWORKS[cluster].tokens;
  const { risk, riskError } = useQuoteStore();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#0D0D0C]">Guarded Execution Terminal</h1>
        <p className="text-xs text-[#0D0D0C]/60">
          Inspect executable quotes (Jupiter on mainnet, Orca on devnet), reference deviation, and risk warnings before authorizing your wallet to sign.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <TradePanel tokens={tokens} />
        </div>
        <div className="space-y-4 xl:col-span-5">
          {riskError ? (
            <p className="rounded-2xl border border-[#b45309]/30 bg-[#fffbeb] px-4 py-3 text-xs text-[#b45309]">
              Risk analysis unavailable: {riskError}
            </p>
          ) : null}
          <RiskScore analysis={risk} />
          <RiskMetrics analysis={risk} />
          {risk ? <RiskWarnings warnings={[...risk.risk.warnings, ...risk.risk.missing]} /> : null}
        </div>
      </div>
    </div>
  );
}
