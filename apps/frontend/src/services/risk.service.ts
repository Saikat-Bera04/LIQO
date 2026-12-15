import { apiRequest } from './api-client';
import type { RiskAnalysisResponse } from '@/types/risk';
import type { TradeRequest } from '@/types/trade';

export const riskService = {
  analyze: (request: TradeRequest) =>
    apiRequest<RiskAnalysisResponse>('/risk/analyze', {
      method: 'POST',
      body: JSON.stringify(request),
    }),
};
