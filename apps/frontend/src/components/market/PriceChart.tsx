'use client';

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState } from '@/components/common/EmptyState';
import type { OhlcvCandle } from '@/types/market';

interface PriceChartProps {
  candles: OhlcvCandle[];
  intervalLabel: string;
}

export function PriceChart({ candles, intervalLabel }: PriceChartProps) {
  const fmt = (ms: number) =>
    new Date(ms).toLocaleString('en-US', { hour12: false, month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  // Numeric time axis: hour labels repeat across days and would collapse as categories.
  const data = candles.map((c) => ({ ...c, time: c.timestamp * 1000 }));
  return (
    <div className="liqo-box p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-medium uppercase tracking-wider text-[#0D0D0C]/55">
          Historical Price ({intervalLabel} Interval)
        </h2>
        <span className="font-mono text-[11px] text-[#0D0D0C]/45">
          {candles.length} candles
        </span>
      </div>

      {candles.length === 0 ? (
        <EmptyState
          title="No historical OHLCV candles available"
          description="Historical price charts require live CoinGecko Onchain OHLCV data from the backend. Fake price movements are never generated."
        />
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <CartesianGrid stroke="rgba(13,13,12,0.08)" strokeDasharray="3 3" />
              <XAxis
                dataKey="time"
                type="number"
                scale="time"
                domain={['dataMin', 'dataMax']}
                tickFormatter={fmt}
                tick={{ fill: '#5c6573', fontSize: 11 }}
                axisLine={{ stroke: 'rgba(13,13,12,0.14)' }}
              />
              <YAxis
                tick={{ fill: '#5c6573', fontSize: 11 }}
                axisLine={{ stroke: 'rgba(13,13,12,0.14)' }}
                domain={['auto', 'auto']}
              />
              <Tooltip
                labelFormatter={(v) => fmt(Number(v))}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: 'rgba(13,13,12,0.15)',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#0D0D0C',
                }}
              />
              <Area
                type="monotone"
                dataKey="close"
                isAnimationActive={false}
                stroke="#0D0D0C"
                fill="rgba(246, 222, 104, 0.35)"
                strokeWidth={1.75}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
