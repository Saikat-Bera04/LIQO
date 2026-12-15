import type { FastifyPluginAsync } from 'fastify';
import { tradeController } from '../controllers/trade.controller.js';
import { EXPENSIVE, SUBMISSION } from '../middleware/rate-limit.js';

/** Mounted under /api/trade: order (unsigned tx) → user signs in Phantom → execute → receipt. */
export const tradeRoutes: FastifyPluginAsync = async (app) => {
  app.post('/order', EXPENSIVE, tradeController.order);
  app.post('/execute', SUBMISSION, tradeController.execute);
  app.post('/receipt', EXPENSIVE, tradeController.receipt);
};
