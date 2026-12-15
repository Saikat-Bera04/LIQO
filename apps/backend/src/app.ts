import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import Fastify from 'fastify';
import { env } from './config/env.js';
import { registerErrorHandler } from './middleware/error-handler.js';
import { registerRateLimit } from './middleware/rate-limit.js';
import { genReqId, registerRequestLogger } from './middleware/request-logger.js';
import { analyticsRoutes } from './routes/analytics.routes.js';
import { healthRoutes } from './routes/health.routes.js';
import { marketRoutes } from './routes/market.routes.js';
import { poolRoutes } from './routes/pool.routes.js';
import { quoteRoutes } from './routes/quote.routes.js';
import { riskRoutes } from './routes/risk.routes.js';
import { tradeRoutes } from './routes/trade.routes.js';
import { loggerOptions } from './utils/logger.js';

export async function buildApp() {
  const app = Fastify({ logger: loggerOptions(), genReqId, bodyLimit: 64 * 1024 });

  await app.register(helmet);
  await app.register(cors, { origin: env.CORS_ORIGIN });
  await registerRateLimit(app);
  registerRequestLogger(app);
  registerErrorHandler(app);

  await app.register(healthRoutes, { prefix: '/api/health' });
  await app.register(marketRoutes, { prefix: '/api/markets' });
  await app.register(poolRoutes, { prefix: '/api/pools' });
  await app.register(analyticsRoutes, { prefix: '/api/analytics' });
  await app.register(riskRoutes, { prefix: '/api/risk' });
  await app.register(quoteRoutes, { prefix: '/api/trade' });
  await app.register(tradeRoutes, { prefix: '/api/trade' });

  return app;
}
