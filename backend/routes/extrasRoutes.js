import { Router } from 'express';
import {
  createTimeCapsule,
  deleteTimeCapsule,
  getAchievements,
  getNotifications,
  getTimeCapsules,
  markNotificationsRead,
  searchAll,
} from '../controllers/extrasController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { timeCapsuleSchema } from '../validators/reviewJournal.validator.js';

const router = Router();
router.use(protect);
router.get('/achievements', getAchievements);
router.get('/notifications', getNotifications);
router.post('/notifications/read', markNotificationsRead);
router.get('/search', searchAll);
router.get('/time-capsules', getTimeCapsules);
router.post('/time-capsules', validate(timeCapsuleSchema), createTimeCapsule);
router.delete('/time-capsules/:id', deleteTimeCapsule);

export default router;
