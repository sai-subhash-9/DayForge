import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import {
  listNotes,
  getNote,
  createNote,
  updateNote,
  deleteNote,
  generateNote,
  transformNote,
} from '../controllers/noteController.js';

const router = Router();
router.use(protect);

router.get('/', listNotes);
router.post('/', createNote);
router.post('/generate', generateNote);
router.get('/:id', getNote);
router.put('/:id', updateNote);
router.delete('/:id', deleteNote);
router.post('/:id/transform', transformNote);

export default router;
