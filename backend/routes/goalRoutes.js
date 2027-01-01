import { Router } from 'express';
import { createGoal, deleteGoal, getGoals, updateGoal } from '../controllers/goalController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createGoalSchema, updateGoalSchema } from '../validators/goalProject.validator.js';

const router = Router();
router.use(protect);
router.get('/', getGoals);
router.post('/', validate(createGoalSchema), createGoal);
router.put('/:id', validate(updateGoalSchema), updateGoal);
router.delete('/:id', deleteGoal);

export default router;
