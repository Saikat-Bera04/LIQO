import type { RiskAssessment } from '@/types';

export function RiskScoreBadge({ assessment }: { assessment: RiskAssessment }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-white">Risk Assessment: {assessment.pair}</h3>
        <span className="rounded-full bg-sky-500/15 px-3 py-1 text-xs font-medium text-sky-300">
          {assessment.level} · {assessment.compositeScore}/100
        </span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <div>
          <p className="text-xs text-slate-400">Liquidity</p>
          <p className="font-medium text-white">{assessment.liquidityScore}</p>
        </div>
        <div>
          <p className="text-xs text-slate-400">Volatility</p>
          <p className="font-medium text-white">{assessment.volatilityScore}</p>
        </div>
        <div>
          <p className="text-xs text-slate-400">Concentration</p>
          <p className="font-medium text-white">{assessment.concentrationScore}</p>
        </div>
        <div>
          <p className="text-xs text-slate-400">Price Impact</p>
          <p className="font-medium text-white">{assessment.priceImpactBps} bps</p>
        </div>
      </div>
    </div>
  );
}
