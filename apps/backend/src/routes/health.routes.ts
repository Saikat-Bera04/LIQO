import type { FastifyPluginAsync } from 'fastify';
import { env } from '../config/env.js';
import { transactionService } from '../services/solana/transaction.service.js';

export const healthRoutes: FastifyPluginAsync = async (app) => {
  app.get('/', async () => {
    const rpc = await transactionService.health().then(
      (r) => ({ ok: r.health === 'ok', ...r }),
      (err: Error) => ({ ok: false, error: err.message })
    );
    const coingeckoConfigured = Boolean(env.COINGECKO_API_KEY);
    return {
      status: rpc.ok && coingeckoConfigured ? 'ok' : 'degraded',
      service: 'depthguard-backend',
      timestamp: new Date().toISOString(),
      integrations: {
        coingecko: { configured: coingeckoConfigured, plan: env.COINGECKO_PLAN },
        jupiter: { apiKeyConfigured: Boolean(env.JUPITER_API_KEY), note: env.JUPITER_API_KEY ? undefined : 'keyless: 0.5 req/s' },
        rpc,
      },
    };
  });
};
