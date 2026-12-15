import type { FastifyRequest } from 'fastify';
import { quoteBody } from '../schemas/quote.schema.js';
import { jupiterService } from '../services/jupiter/jupiter.service.js';

export const quoteController = {
  quote: async (req: FastifyRequest) => ({ quote: await jupiterService.quote(quoteBody.parse(req.body)) }),
};
