'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState } from '@/components/common/EmptyState';
import type { RiskAnalysisResponse } from '@/types/risk';

const LABELS: Record<string, string> = {
  liquidityPressure: 'Liquidity',
  volatility: 'Volatility',
  concentration: 'Concentration',
  quoteDeviation: 'Quote deviation',
};

export function RiskBreakdown({ analysis }: { analysis: RiskAnalysisResponse | null }) {
  if (!analysis) {
    return (
      <EmptyState
        title="Risk breakdown unavailable"
        description="Run a risk evaluation against live backend pool data to inspect factor weights."
      />
    );
  }

  // Missing components are listed, not drawn as 0.
  const components = analysis.risk.components;
  const data = components
    .filter((c) => c.score !== null)
    .map((c) => ({
      factor: `${LABELS[c.component] ?? c.component} (${Math.round(c.weight * 100)}%) · ${c.score}`,
      score: c.score,
    }));
  const missing = components.filter((c) => c.score === null);

  return (
    <div className="liqo-box p-4">
      <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-[#0D0D0C]/55">
        Risk Factor Breakdown (0–100)
      </h2>
      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical">
            <CartesianGrid stroke="rgba(13,13,12,0.08)" strokeDasharray="3 3" />
            <XAxis
              type="number"
              domain={[0, 100]}
              tick={{ fill: '#5c6573', fontSize: 11 }}
              axisLine={{ stroke: 'rgba(13,13,12,0.14)' }}
            />
            <YAxis
              type="category"
              dataKey="factor"
              width={170}
              tick={{ fill: '#5c6573', fontSize: 11 }}
              axisLine={{ stroke: 'rgba(13,13,12,0.14)' }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#FFFFFF',
                borderColor: 'rgba(13,13,12,0.15)',
                borderRadius: '12px',
                fontSize: '12px',
                color: '#0D0D0C',
              }}
            />
            <Bar dataKey="score" fill="#0D0D0C" radius={[0, 6, 6, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      {missing.length > 0 ? (
        <ul className="mt-3 space-y-1 text-[11px] text-[#b45309]">
          {missing.map((c) => (
            <li key={c.component}>
              {LABELS[c.component] ?? c.component} unavailable: {c.missingReason ?? c.explanation}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
