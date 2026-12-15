import { Router } from 'express';
import { tradeController } from '../controllers/index.js';
import { validateBody } from '../middleware/error-handler.js';
import {
  beginTradeSchema,
  cancelTradeSchema,
  finalizeTradeSchema,
} from '../schemas/index.js';

export const tradeRouter = Router();
tradeRouter.get('/', tradeController.list);
tradeRouter.post('/begin', validateBody(beginTradeSchema), tradeController.begin);
tradeRouter.post('/finalize', validateBody(finalizeTradeSchema), tradeController.finalize);
tradeRouter.post('/cancel', validateBody(cancelTradeSchema), tradeController.cancel);
