import type { Request, Response } from 'express';
import { marketService } from '../services/market/market.service.js';
import { analyticsService } from '../services/analytics/analytics.service.js';
import { riskService } from '../services/risk/risk.service.js';
import { executionService } from '../services/execution/execution.service.js';
import { solanaService } from '../services/solana/solana.service.js';
import { AppError } from '../utils/errors.js';

export const healthController = {
  getHealth(_req: Request, res: Response): void {
    res.json({
      status: 'ok',
      service: 'depthguard-backend',
      timestamp: new Date().toISOString(),
      programId: solanaService.getProgramId(),
    });
  },
};

export const marketController = {
  list(_req: Request, res: Response): void {
    res.json({ markets: marketService.getMarkets() });
  },
  getByPair(req: Request, res: Response): void {
    const pairParam = String(req.params.pair ?? '').replace('-', '/');
    const market = marketService.getMarketByPair(pairParam);
    if (!market) {
      throw new AppError(404, `Market ${pairParam} not found`, 'MARKET_NOT_FOUND');
    }
    res.json({ market });
  },
};

export const poolController = {
  list(req: Request, res: Response): void {
    const pair = typeof req.query.pair === 'string' ? req.query.pair : undefined;
    res.json({ pools: marketService.getPoolDepthMetrics(pair) });
  },
};

export const analyticsController = {
  overview(_req: Request, res: Response): void {
    res.json({ analytics: analyticsService.getOverview() });
  },
};

export const riskController = {
  evaluate(req: Request, res: Response): void {
    const { pair, tradeSizeUsd } = req.body as { pair: string; tradeSizeUsd: number };
    const assessment = riskService.evaluatePairRisk(pair, tradeSizeUsd);
    res.json({ assessment });
  },
};

export const quoteController = {
  async create(req: Request, res: Response): Promise<void> {
    const quote = await executionService.createGuardedQuote(req.body);
    res.json({ quote });
  },
};

export const tradeController = {
  list(_req: Request, res: Response): void {
    res.json({ trades: executionService.listTrades() });
  },
  begin(req: Request, res: Response): void {
    const trade = executionService.beginTrade(req.body);
    res.status(201).json({ trade });
  },
  finalize(req: Request, res: Response): void {
    const { tradeId, actualOutAmount, txSignature } = req.body as {
      tradeId: string;
      actualOutAmount: string;
      txSignature?: string;
    };
    const trade = executionService.finalizeTrade(tradeId, actualOutAmount, txSignature);
    res.json({ trade });
  },
  cancel(req: Request, res: Response): void {
    const { tradeId } = req.body as { tradeId: string };
    const trade = executionService.cancelTrade(tradeId);
    res.json({ trade });
  },
};
