import { Router } from 'express';
import { analyticsController } from '../controllers/index.js';

export const analyticsRouter = Router();
analyticsRouter.get('/overview', analyticsController.overview);
