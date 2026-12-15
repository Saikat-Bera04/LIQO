'use client';

import { useCallback, useState } from 'react';
import { riskService } from '@/services/risk.service';
import type { RiskAssessment } from '@/types/risk';

export function useRiskAnalysis() {
  const [assessment, setAssessment] = useState<RiskAssessment | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const evaluate = useCallback(
    async (pair: string, tradeSizeUsd: number, slippageBps = 50) => {
      setLoading(true);
      setError(null);
      try {
        const res = await riskService.evaluate(pair, tradeSizeUsd, slippageBps);
        setAssessment(res.assessment);
        return res.assessment;
      } catch (err) {
        setAssessment(null);
        setError(
          err instanceof Error ? err.message : 'Risk analysis unavailable.'
        );
        return null;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return { assessment, loading, error, evaluate };
}
