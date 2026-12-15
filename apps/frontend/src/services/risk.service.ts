import { apiRequest } from './api-client';
import type { RiskEvaluationResponse } from '@/types/risk';

export const riskService = {
  evaluate: (pair: string, tradeSizeUsd: number, slippageBps = 50) =>
    apiRequest<RiskEvaluationResponse>('/risk/evaluate', {
      method: 'POST',
      body: JSON.stringify({ pair, tradeSizeUsd, slippageBps }),
    }),
};
