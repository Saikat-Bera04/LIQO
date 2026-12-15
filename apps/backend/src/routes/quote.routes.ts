import type { FastifyPluginAsync } from 'fastify';
import { quoteController } from '../controllers/quote.controller.js';
import { EXPENSIVE } from '../middleware/rate-limit.js';

/** Mounted under /api/trade. Quote only — nothing to sign. */
export const quoteRoutes: FastifyPluginAsync = async (app) => {
  app.post('/quote', EXPENSIVE, quoteController.quote);
};
