import type { FastifyPluginAsync } from 'fastify';
import { riskController } from '../controllers/risk.controller.js';
import { EXPENSIVE } from '../middleware/rate-limit.js';

export const riskRoutes: FastifyPluginAsync = async (app) => {
  app.post('/analyze', EXPENSIVE, riskController.analyze);
};
