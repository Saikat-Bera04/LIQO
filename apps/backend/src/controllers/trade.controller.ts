import type { FastifyRequest } from 'fastify';
import { executeBody, orderBody, receiptBody } from '../schemas/trade.schema.js';
import { AppError } from '../utils/errors.js';
import { executionService } from '../services/execution/execution.service.js';
import { receiptService } from '../services/execution/receipt.service.js';
import { guardService } from '../services/guard/guard.service.js';

export const tradeController = {
  order: async (req: FastifyRequest) => ({
    order: await executionService.createOrder(orderBody.parse(req.body)),
    next: 'Sign `order.transaction` in the wallet, then POST it with requestId to /api/trade/execute.',
  }),

  execute: async (req: FastifyRequest) => {
    const { signedTransaction, requestId } = executeBody.parse(req.body);
    return { execution: await executionService.execute(signedTransaction, requestId) };
  },

  guardedOrder: async (req: FastifyRequest) => ({
    order: await guardService.createOrder(orderBody.parse(req.body)),
    next: 'Sign `order.transaction` in the wallet, then POST it with requestId to /api/trade/guarded-submit.',
  }),

  guardedSubmit: async (req: FastifyRequest) => {
    const { signedTransaction, requestId } = executeBody.parse(req.body);
    return { submission: await guardService.submit(signedTransaction, requestId) };
  },

  receipt: async (req: FastifyRequest) => {
    const body = receiptBody.parse(req.body);
    const guarded = body.requestId ? guardService.getOrder(body.requestId) : undefined;
    const tracked = guarded ?? (body.requestId ? executionService.getOrder(body.requestId) : undefined);
    if (tracked && (tracked.taker !== body.owner || tracked.inputMint !== body.inputMint || tracked.outputMint !== body.outputMint)) {
      throw new AppError(400, 'owner/mints do not match the order issued for this requestId', 'VALIDATION_ERROR');
    }
    return {
      receipt: await receiptService.verify({
        ...body,
        quotedOutAmount: body.quotedOutAmount ?? tracked?.outAmount,
        minOutAmount: body.minOutAmount ?? tracked?.minOutAmount,
        guardTradeId: guarded ? guarded.requestId.slice('dg-'.length) : undefined,
      }),
    };
  },
};
