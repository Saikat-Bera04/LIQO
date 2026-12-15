import type { PoolDepthMetric } from '@/types';
import { formatUsd } from '@/lib/format';

export function PoolDepthList({ pools }: { pools: PoolDepthMetric[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {pools.map((pool) => (
        <div
          key={pool.poolAddress}
          className="rounded-xl border border-slate-800 bg-slate-900/60 p-5"
        >
          <div className="flex items-center justify-between">
            <span className="font-semibold text-white">{pool.dex}</span>
            <span className="text-xs text-slate-400">{pool.pair}</span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
            <div>
              <p className="text-xs text-slate-400">TVL</p>
              <p className="font-medium text-white">{formatUsd(pool.tvlUsd)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">+2% Depth</p>
              <p className="font-medium text-emerald-400">
                {formatUsd(pool.askDepth2PctUsd)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">-2% Depth</p>
              <p className="font-medium text-rose-400">
                {formatUsd(pool.bidDepth2PctUsd)}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
