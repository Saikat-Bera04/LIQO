import { Router } from 'express';
import { riskController } from '../controllers/index.js';
import { validateBody } from '../middleware/error-handler.js';
import { riskEvaluateSchema } from '../schemas/index.js';

export const riskRouter = Router();
riskRouter.post('/evaluate', validateBody(riskEvaluateSchema), riskController.evaluate);
