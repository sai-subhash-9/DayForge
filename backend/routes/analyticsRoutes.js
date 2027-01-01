import { Router } from 'express';
import {
  getCalendar,
  getCategories,
  getHeatmap,
  getMonthly,
  getOverview,
  getWeekly,
} from '../controllers/analyticsController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);
router.get('/overview', getOverview);
router.get('/weekly', getWeekly);
router.get('/monthly', getMonthly);
router.get('/categories', getCategories);
router.get('/heatmap', getHeatmap);
router.get('/calendar', getCalendar);

export default router;
