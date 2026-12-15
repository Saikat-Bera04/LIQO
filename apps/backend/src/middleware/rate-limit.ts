import rateLimit from '@fastify/rate-limit';
import type { FastifyInstance } from 'fastify';

/** Default for every route. */
export async function registerRateLimit(app: FastifyInstance): Promise<void> {
  await app.register(rateLimit, { global: true, max: 120, timeWindow: '1 minute' });
}

/** Routes that fan out to several upstream calls. */
export const EXPENSIVE = { config: { rateLimit: { max: 20, timeWindow: '1 minute' } } };

/** Transaction submission. */
export const SUBMISSION = { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } };
