'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState } from '@/components/common/EmptyState';
import type { PoolDepthMetric } from '@/types/market';

export function PoolComparison({ pools }: { pools: PoolDepthMetric[] }) {
  const data = pools.map((p) => ({
    dex: p.dex,
    bidDepth: p.bidDepth2PctUsd,
    askDepth: p.askDepth2PctUsd,
  }));

  return (
    <div className="liqo-box liqo-box-sage p-4">
      <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-[#0D0D0C]/55">
        Pool Depth Comparison (±2% USD)
      </h2>
      {data.length === 0 ? (
        <EmptyState
          title="Pool comparison unavailable"
          description="Cross-DEX depth comparison requires at least one observed pool from the backend."
        />
      ) : (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid stroke="rgba(13,13,12,0.08)" strokeDasharray="3 3" />
              <XAxis
                dataKey="dex"
                tick={{ fill: '#5c6573', fontSize: 11 }}
                axisLine={{ stroke: 'rgba(13,13,12,0.14)' }}
              />
              <YAxis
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
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="bidDepth" name="-2% Bid" fill="#15803d" radius={[4, 4, 0, 0]} />
              <Bar dataKey="askDepth" name="+2% Ask" fill="#b91c1c" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
