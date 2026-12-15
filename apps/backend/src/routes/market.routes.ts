import type { FastifyPluginAsync } from 'fastify';
import { marketController } from '../controllers/market.controller.js';

export const marketRoutes: FastifyPluginAsync = async (app) => {
  app.get('/solana', marketController.solana);
  app.get('/token/:mint', marketController.token);
};
