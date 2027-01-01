import { Router } from 'express';
import {
  getReviews,
  saveDailyReview,
  saveMonthlyReview,
  saveWeeklyReview,
} from '../controllers/reviewController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  dailyReviewSchema,
  monthlyReviewSchema,
  weeklyReviewSchema,
} from '../validators/reviewJournal.validator.js';

const router = Router();
router.use(protect);
router.get('/', getReviews);
router.post('/daily', validate(dailyReviewSchema), saveDailyReview);
router.post('/weekly', validate(weeklyReviewSchema), saveWeeklyReview);
router.post('/monthly', validate(monthlyReviewSchema), saveMonthlyReview);

export default router;
