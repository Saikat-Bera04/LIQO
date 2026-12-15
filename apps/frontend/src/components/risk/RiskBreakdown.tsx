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
import type { RiskAssessment } from '@/types/risk';

export function RiskBreakdown({ assessment }: { assessment: RiskAssessment | null }) {
  if (!assessment) {
    return (
      <EmptyState
        title="Risk breakdown unavailable"
        description="Run a risk evaluation against live backend pool data to inspect factor weights."
      />
    );
  }

  const data = [
    { factor: 'Liquidity (35%)', score: assessment.liquidityScore },
    { factor: 'Volatility (15%)', score: assessment.volatilityScore },
    { factor: 'Concentration (15%)', score: assessment.concentrationScore },
  ];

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
              width={130}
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
    </div>
  );
}
