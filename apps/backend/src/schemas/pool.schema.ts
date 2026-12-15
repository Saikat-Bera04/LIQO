import { z } from 'zod';
import { TOKEN_POOL_SORTS } from '../services/coingecko/coingecko.client.js';
import { solanaAddress } from './common.schema.js';

export const poolAddressParams = z.object({ address: solanaAddress });

export const tokenPoolsQuery = z.object({
  page: z.coerce.number().int().min(1).max(10).default(1),
  sort: z.enum(TOKEN_POOL_SORTS).optional(),
});
