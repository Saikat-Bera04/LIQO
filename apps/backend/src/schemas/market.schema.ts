import { z } from 'zod';
import { solanaAddress } from './common.schema.js';

export { pageQuery } from './common.schema.js';

export const mintParams = z.object({ mint: solanaAddress });

export const analyticsQuery = z.object({
  timeframe: z.enum(['minute', 'hour', 'day']).default('hour'),
  aggregate: z.coerce.number().int().default(1),
  window: z.coerce.number().int().min(2).max(499).default(24),
}).refine(
  (q) => ({ minute: [1, 5, 15], hour: [1, 4, 12], day: [1] })[q.timeframe].includes(q.aggregate),
  { message: 'aggregate must be 1/5/15 for minute, 1/4/12 for hour, 1 for day', path: ['aggregate'] }
);
