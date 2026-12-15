import { Router } from 'express';
import { poolController } from '../controllers/index.js';

export const poolRouter = Router();
poolRouter.get('/', poolController.list);
