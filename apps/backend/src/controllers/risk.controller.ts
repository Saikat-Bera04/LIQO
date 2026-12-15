import type { FastifyRequest } from 'fastify';
import { riskAnalyzeBody } from '../schemas/risk.schema.js';
import { riskService } from '../services/risk/risk.service.js';

export const riskController = {
  analyze: (req: FastifyRequest) => riskService.analyze(riskAnalyzeBody.parse(req.body)),
};
