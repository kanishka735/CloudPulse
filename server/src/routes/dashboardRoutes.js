import { Router } from 'express';
import { dashboardStats } from '../controllers/dashboardController.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const dashboardRoutes = Router();
dashboardRoutes.get('/stats', requireDatabase, asyncHandler(dashboardStats));

export default dashboardRoutes;
