import type { FastifyPluginAsync } from 'fastify';
import { analyticsController } from '../controllers/analytics.controller.js';
import { EXPENSIVE } from '../middleware/rate-limit.js';

export const analyticsRoutes: FastifyPluginAsync = async (app) => {
  app.get('/:mint', EXPENSIVE, analyticsController.token);
};
