'use client';

import { useCallback, useState } from 'react';
import { riskService } from '@/services/risk.service';
import type { RiskAnalysisResponse } from '@/types/risk';
import type { TradeRequest } from '@/types/trade';

export function useRiskAnalysis() {
  const [analysis, setAnalysis] = useState<RiskAnalysisResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const evaluate = useCallback(async (request: TradeRequest) => {
    setLoading(true);
    setError(null);
    try {
      const res = await riskService.analyze(request);
      setAnalysis(res);
      return res;
    } catch (err) {
      setAnalysis(null);
      setError(err instanceof Error ? err.message : 'Risk analysis unavailable.');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { analysis, loading, error, evaluate };
}
