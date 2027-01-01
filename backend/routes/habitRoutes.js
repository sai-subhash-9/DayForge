import { Router } from 'express';
import {
  createHabit,
  deleteHabit,
  getHabitHistory,
  getHabits,
  logHabit,
  updateHabit,
} from '../controllers/habitController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createHabitSchema, logHabitSchema, updateHabitSchema } from '../validators/habit.validator.js';

const router = Router();
router.use(protect);
router.get('/', getHabits);
router.post('/', validate(createHabitSchema), createHabit);
router.put('/:id', validate(updateHabitSchema), updateHabit);
router.delete('/:id', deleteHabit);
router.post('/:id/log', validate(logHabitSchema), logHabit);
router.get('/:id/history', getHabitHistory);

export default router;
