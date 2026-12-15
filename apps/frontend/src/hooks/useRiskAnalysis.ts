'use client';

import { useCallback, useRef, useState } from 'react';
import { riskService } from '@/services/risk.service';
import type { RiskAnalysisResponse } from '@/types/risk';
import type { TradeRequest } from '@/types/trade';

export function useRiskAnalysis() {
  const [analysis, setAnalysis] = useState<RiskAnalysisResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  /** Responses from a superseded request are dropped, so a quick token switch never shows the wrong token's risk. */
  const evaluate = useCallback(async (request: TradeRequest) => {
    const id = ++latest.current;
    setLoading(true);
    setError(null);
    try {
      const res = await riskService.analyze(request);
      if (id === latest.current) setAnalysis(res);
      return res;
    } catch (err) {
      if (id === latest.current) {
        setAnalysis(null);
        setError(err instanceof Error ? err.message : 'Risk analysis unavailable.');
      }
      return null;
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, []);

  return { analysis, loading, error, evaluate };
}
