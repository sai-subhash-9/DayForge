import { Router } from 'express';
import {
  bulkOperateTasks,
  carryForwardTasks,
  createTask,
  deleteTask,
  duplicateTask,
  getTasks,
  getTomorrowPlan,
  reorderTasks,
  saveTomorrowPlan,
  updateTask,
  updateTaskStatus,
} from '../controllers/taskController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  bulkTaskSchema,
  carryForwardSchema,
  createTaskSchema,
  reorderTasksSchema,
  tomorrowPlanSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
} from '../validators/task.validator.js';

const router = Router();
router.use(protect);
router.get('/', getTasks);
router.post('/', validate(createTaskSchema), createTask);
router.post('/bulk', validate(bulkTaskSchema), bulkOperateTasks);
router.patch('/reorder', validate(reorderTasksSchema), reorderTasks);
router.get('/tomorrow-plan', getTomorrowPlan);
router.put('/tomorrow-plan', validate(tomorrowPlanSchema), saveTomorrowPlan);
router.post('/carry-forward', validate(carryForwardSchema), carryForwardTasks);
router.put('/:id', validate(updateTaskSchema), updateTask);
router.patch('/:id/status', validate(updateTaskStatusSchema), updateTaskStatus);
router.post('/:id/duplicate', duplicateTask);
router.delete('/:id', deleteTask);

export default router;
