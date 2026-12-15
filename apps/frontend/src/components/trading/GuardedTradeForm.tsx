'use client';

import { useState } from 'react';
import { depthguardApi } from '@/services/api';
import { useTradeStore } from '@/stores/useTradeStore';
import type { RiskAssessment } from '@/types';
import { RiskScoreBadge } from '@/components/risk/RiskScoreBadge';

export function GuardedTradeForm() {
  const { selectedPair, tradeSizeUsd, slippageBps, setSelectedPair, setTradeSizeUsd } =
    useTradeStore();
  const [assessment, setAssessment] = useState<RiskAssessment | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function handleSimulate(e: React.FormEvent) {
    e.preventDefault();
    setStatus('Evaluating liquidity & execution risk...');
    try {
      const res = await depthguardApi.evaluateRisk(selectedPair, tradeSizeUsd, slippageBps);
      setAssessment(res.assessment);
      setStatus(null);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Failed to evaluate risk');
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSimulate}
        className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="text-slate-400">Market Pair</span>
            <select
              value={selectedPair}
              onChange={(e) => setSelectedPair(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
            >
              <option value="SOL/USDC">SOL/USDC</option>
              <option value="JUP/USDC">JUP/USDC</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="text-slate-400">Trade Size (USD)</span>
            <input
              type="number"
              min={10}
              value={tradeSizeUsd}
              onChange={(e) => setTradeSizeUsd(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
            />
          </label>
        </div>
        <button
          type="submit"
          className="rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
        >
          Simulate Guarded Trade
        </button>
        {status ? <p className="text-xs text-slate-400">{status}</p> : null}
      </form>
      {assessment ? <RiskScoreBadge assessment={assessment} /> : null}
    </div>
  );
}
