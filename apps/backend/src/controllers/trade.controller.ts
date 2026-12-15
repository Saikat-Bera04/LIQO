import type { FastifyRequest } from 'fastify';
import { executeBody, guardedOrderBody, orderBody, receiptBody } from '../schemas/trade.schema.js';
import { AppError } from '../utils/errors.js';
import { executionService } from '../services/execution/execution.service.js';
import { receiptServices } from '../services/execution/receipt.service.js';
import { guardForRequest, guardServices } from '../services/guard/guard.service.js';

export const tradeController = {
  order: async (req: FastifyRequest) => ({
    order: await executionService.createOrder(orderBody.parse(req.body)),
    next: 'Sign `order.transaction` in the wallet, then POST it with requestId to /api/trade/execute.',
  }),

  execute: async (req: FastifyRequest) => {
    const { signedTransaction, requestId } = executeBody.parse(req.body);
    return { execution: await executionService.execute(signedTransaction, requestId) };
  },

  guardedOrder: async (req: FastifyRequest) => {
    const { cluster, ...p } = guardedOrderBody.parse(req.body);
    return {
      order: await guardServices[cluster].createOrder(p),
      next: 'Sign `order.transaction` in the wallet, then POST it with requestId to /api/trade/guarded-submit.',
    };
  },

  guardedSubmit: async (req: FastifyRequest) => {
    const { signedTransaction, requestId } = executeBody.parse(req.body);
    const guard = guardForRequest(requestId);
    if (!guard) throw new AppError(404, 'Unknown or expired requestId — request a new guarded order', 'ORDER_UNKNOWN');
    return { submission: await guard.submit(signedTransaction, requestId) };
  },

  receipt: async (req: FastifyRequest) => {
    const body = receiptBody.parse(req.body);
    const guarded = body.requestId ? guardForRequest(body.requestId)?.getOrder(body.requestId) : undefined;
    const tracked = guarded ?? (body.requestId ? executionService.getOrder(body.requestId) : undefined);
    if (tracked && (tracked.taker !== body.owner || tracked.inputMint !== body.inputMint || tracked.outputMint !== body.outputMint)) {
      throw new AppError(400, 'owner/mints do not match the order issued for this requestId', 'VALIDATION_ERROR');
    }
    const { cluster, ...rest } = body;
    return {
      receipt: await receiptServices[guarded?.cluster ?? cluster].verify({
        ...rest,
        quotedOutAmount: body.quotedOutAmount ?? tracked?.outAmount,
        minOutAmount: body.minOutAmount ?? tracked?.minOutAmount,
        guardTradeId: guarded?.tradeId,
      }),
    };
  },
};
