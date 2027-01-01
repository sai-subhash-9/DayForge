import { Router } from 'express';
import {
  chat,
  createTaskPreview,
  dailyInsight,
  deleteCredentials,
  getStatus,
  monthlyReview,
  saveCredentials,
  tomorrowPlan,
  validateCredentials,
  weeklyReview,
} from '../controllers/aiController.js';
import { protect } from '../middleware/auth.js';
import { aiUserLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import {
  aiChatSchema,
  aiTaskPreviewSchema,
  aiTomorrowPlanSchema,
  saveApiKeySchema,
} from '../validators/ai.validator.js';

const router = Router();
router.use(protect);

router.get('/status', getStatus);
router.post('/credentials', validate(saveApiKeySchema), saveCredentials);
router.post('/credentials/validate', aiUserLimiter, validateCredentials);
router.delete('/credentials', deleteCredentials);

router.post('/chat', aiUserLimiter, validate(aiChatSchema), chat);
router.post('/daily-insight', aiUserLimiter, dailyInsight);
router.post('/weekly-review', aiUserLimiter, weeklyReview);
router.post('/monthly-review', aiUserLimiter, monthlyReview);
router.post('/tomorrow-plan', aiUserLimiter, validate(aiTomorrowPlanSchema), tomorrowPlan);
router.post('/create-task-preview', aiUserLimiter, validate(aiTaskPreviewSchema), createTaskPreview);

export default router;
