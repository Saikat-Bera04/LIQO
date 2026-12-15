import { Router } from 'express';
import { quoteController } from '../controllers/index.js';
import { validateBody } from '../middleware/error-handler.js';
import { quoteRequestSchema } from '../schemas/index.js';

export const quoteRouter = Router();
quoteRouter.post('/', validateBody(quoteRequestSchema), quoteController.create);
