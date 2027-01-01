import { Router } from 'express';
import { deleteJournal, getJournals, upsertJournal } from '../controllers/journalController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { journalUpsertSchema } from '../validators/reviewJournal.validator.js';

const router = Router();
router.use(protect);
router.get('/', getJournals);
router.post('/', validate(journalUpsertSchema), upsertJournal);
router.delete('/:id', deleteJournal);

export default router;
