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
import type { PoolConcentration } from '@/types/market';
import { formatAddress, toNumber } from '@/lib/format';

/** Liquidity shares across eligible, de-duplicated pools (the inputs to the HHI). */
export function LiquidityDistribution({
  concentration,
  poolNames,
}: {
  concentration: PoolConcentration | null;
  poolNames: Record<string, string>;
}) {
  const data = (concentration?.shares ?? []).map((s) => ({
    name: poolNames[s.address] ?? formatAddress(s.address, 4),
    sharePct: Number((s.share * 100).toFixed(2)),
    liquidityUsd: toNumber(s.liquidityUsd),
  }));

  return (
    <div className="liqo-box p-4">
      <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-[#0D0D0C]/55">
        Liquidity Distribution (%)
        {concentration?.hhi != null ? ` · HHI ${concentration.hhi.toFixed(3)}` : ''}
      </h2>
      {data.length === 0 ? (
        <EmptyState
          title="Distribution unavailable"
          description="Shares render once the backend reports eligible pools for this token."
        />
      ) : (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid stroke="rgba(13,13,12,0.08)" strokeDasharray="3 3" />
              <XAxis
                dataKey="name"
                tick={{ fill: '#5c6573', fontSize: 11 }}
                axisLine={{ stroke: 'rgba(13,13,12,0.14)' }}
              />
              <YAxis
                tick={{ fill: '#5c6573', fontSize: 11 }}
                axisLine={{ stroke: 'rgba(13,13,12,0.14)' }}
                unit="%"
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
              <Bar dataKey="sharePct" fill="#0D0D0C" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
