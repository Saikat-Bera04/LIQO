import type { FastifyPluginAsync } from 'fastify';
import { poolController } from '../controllers/pool.controller.js';

export const poolRoutes: FastifyPluginAsync = async (app) => {
  app.get('/token/:mint', poolController.byToken);
  app.get('/:address', poolController.byAddress);
};
