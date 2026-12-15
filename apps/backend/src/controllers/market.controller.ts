import type { FastifyRequest } from 'fastify';
import { mintParams, pageQuery } from '../schemas/market.schema.js';
import { marketService } from '../services/market/market.service.js';

export const marketController = {
  solana: (req: FastifyRequest) => marketService.solanaMarkets(pageQuery.parse(req.query).page),
  token: (req: FastifyRequest) => marketService.tokenMarket(mintParams.parse(req.params).mint, pageQuery.parse(req.query).page),
};
