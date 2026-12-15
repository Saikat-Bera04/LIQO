import type { RiskAssessment } from '@depthguard/shared-types';
import { evaluateExecutionRisk } from '../../algorithms/risk-engine.js';
import { AppError } from '../../utils/errors.js';
import { marketService } from '../market/market.service.js';

export class RiskService {
  evaluatePairRisk(pair: string, tradeSizeUsd: number): RiskAssessment {
    const [snapshot] = marketService.getPoolSnapshots(pair);
    if (!snapshot) {
      throw new AppError(404, `No liquidity snapshot found for pair ${pair}`, 'PAIR_NOT_FOUND');
    }
    return evaluateExecutionRisk(snapshot, tradeSizeUsd);
  }
}

export const riskService = new RiskService();
