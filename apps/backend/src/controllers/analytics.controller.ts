import type { FastifyRequest } from 'fastify';
import { analyticsQuery, mintParams } from '../schemas/market.schema.js';
import { analyticsService } from '../services/analytics/analytics.service.js';

export const analyticsController = {
  token: (req: FastifyRequest) =>
    analyticsService.tokenAnalytics(mintParams.parse(req.params).mint, analyticsQuery.parse(req.query)),
};
