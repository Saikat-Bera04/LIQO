import { Router } from 'express';
import { marketController } from '../controllers/index.js';

export const marketRouter = Router();
marketRouter.get('/', marketController.list);
marketRouter.get('/:pair', marketController.getByPair);
