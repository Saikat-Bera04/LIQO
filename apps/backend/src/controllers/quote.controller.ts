import type { FastifyRequest } from 'fastify';
import { QUOTE_MAX_AGE_MS } from '../config/constants.js';
import { quoteBody } from '../schemas/quote.schema.js';
import { OrcaDevnetRouteSource } from '../services/guard/route-sources.js';
import { jupiterService } from '../services/jupiter/jupiter.service.js';
import type { QuoteSummary } from '../types/execution.types.js';

const orcaDevnet = new OrcaDevnetRouteSource();
/** Quoting needs no wallet; Orca only uses this address to name token accounts. */
const QUOTE_ONLY_TAKER = '11111111111111111111111111111111';

export const quoteController = {
  quote: async (req: FastifyRequest): Promise<{ quote: QuoteSummary }> => {
    const { cluster, ...swap } = quoteBody.parse(req.body);
    if (cluster === 'mainnet') return { quote: await jupiterService.quote(swap) };
    const r = await orcaDevnet.route({ ...swap, taker: QUOTE_ONLY_TAKER });
    const now = Date.now();
    return {
      quote: {
        source: r.source,
        requestId: `orca-devnet-${now}`,
        inputMint: r.inputMint,
        outputMint: r.outputMint,
        inAmount: r.inAmount,
        outAmount: r.outAmount,
        minOutAmount: r.minOutAmount,
        slippageBps: r.slippageBps,
        priceImpactPct: r.priceImpactPct,
        inUsdValue: null,
        outUsdValue: null,
        router: r.router,
        route: r.route,
        fetchedAt: new Date(now).toISOString(),
        expiresAt: new Date(now + QUOTE_MAX_AGE_MS).toISOString(),
      },
    };
  },
};
