import { Router } from 'express';
import { createProject, deleteProject, getProjects, updateProject } from '../controllers/projectController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createProjectSchema, updateProjectSchema } from '../validators/goalProject.validator.js';

const router = Router();
router.use(protect);
router.get('/', getProjects);
router.post('/', validate(createProjectSchema), createProject);
router.put('/:id', validate(updateProjectSchema), updateProject);
router.delete('/:id', deleteProject);

export default router;
