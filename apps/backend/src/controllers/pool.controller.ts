import type { FastifyRequest } from 'fastify';
import { mintParams } from '../schemas/market.schema.js';
import { poolAddressParams, tokenPoolsQuery } from '../schemas/pool.schema.js';
import { DEFAULT_TOKEN_POOL_SORT } from '../services/coingecko/coingecko.client.js';
import { poolService } from '../services/market/pool.service.js';

export const poolController = {
  async byToken(req: FastifyRequest) {
    const { mint } = mintParams.parse(req.params);
    const { page, sort } = tokenPoolsQuery.parse(req.query);
    const { value, fetchedAt, cached } = await poolService.tokenPools(mint, page, sort);
    return { mint, page, sort: sort ?? DEFAULT_TOKEN_POOL_SORT, fetchedAt, cached, pools: value };
  },
  async byAddress(req: FastifyRequest) {
    const { address } = poolAddressParams.parse(req.params);
    const { value, fetchedAt, cached } = await poolService.pool(address);
    return { fetchedAt, cached, pool: value };
  },
};
