import type { FastifyPluginAsync } from 'fastify';
import { tradeController } from '../controllers/trade.controller.js';
import { EXPENSIVE, SUBMISSION } from '../middleware/rate-limit.js';

/** Mounted under /api/trade: order (unsigned tx) → user signs in Phantom → execute → receipt. */
export const tradeRoutes: FastifyPluginAsync = async (app) => {
  app.post('/order', EXPENSIVE, tradeController.order);
  app.post('/execute', SUBMISSION, tradeController.execute);
  // Guarded: Jupiter /build wrapped in DepthGuard begin/finalize → user signs → backend sends once.
  app.post('/guarded-order', EXPENSIVE, tradeController.guardedOrder);
  app.post('/guarded-submit', SUBMISSION, tradeController.guardedSubmit);
  app.post('/receipt', EXPENSIVE, tradeController.receipt);
};
