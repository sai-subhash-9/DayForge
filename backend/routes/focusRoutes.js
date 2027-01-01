import { Router } from 'express';
import { completeFocusSession, getFocusHistory } from '../controllers/focusController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { focusCompleteSchema } from '../validators/reviewJournal.validator.js';

const router = Router();
router.use(protect);
router.post('/complete', validate(focusCompleteSchema), completeFocusSession);
router.get('/history', getFocusHistory);

export default router;
