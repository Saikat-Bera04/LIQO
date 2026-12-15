import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler } from './middleware/error-handler.js';
import { analyticsRouter } from './routes/analytics.routes.js';
import { healthRouter } from './routes/health.routes.js';
import { marketRouter } from './routes/market.routes.js';
import { poolRouter } from './routes/pool.routes.js';
import { quoteRouter } from './routes/quote.routes.js';
import { riskRouter } from './routes/risk.routes.js';
import { tradeRouter } from './routes/trade.routes.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN }));
  app.use(express.json());

  app.use('/api/health', healthRouter);
  app.use('/api/markets', marketRouter);
  app.use('/api/pools', poolRouter);
  app.use('/api/analytics', analyticsRouter);
  app.use('/api/risk', riskRouter);
  app.use('/api/quotes', quoteRouter);
  app.use('/api/trades', tradeRouter);

  app.use(errorHandler);
  return app;
}
