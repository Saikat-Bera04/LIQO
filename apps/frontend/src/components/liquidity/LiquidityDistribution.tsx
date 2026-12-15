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
import type { PoolDepthMetric } from '@/types/market';

export function LiquidityDistribution({ pools }: { pools: PoolDepthMetric[] }) {
  const totalTvl = pools.reduce((acc, p) => acc + p.tvlUsd, 0);
  const data = pools.map((p) => ({
    name: p.dex,
    sharePct: totalTvl > 0 ? Number(((p.tvlUsd / totalTvl) * 100).toFixed(2)) : 0,
    tvlUsd: p.tvlUsd,
  }));

  return (
    <div className="liqo-box p-4">
      <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-[#0D0D0C]/55">
        Liquidity Distribution (%)
      </h2>
      {data.length === 0 ? (
        <EmptyState
          title="Distribution unavailable"
          description="Pool share distribution renders once live pool TVL data is available."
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
