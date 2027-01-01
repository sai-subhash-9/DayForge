import { Router } from 'express';
import { deleteAccount, exportData, getProfile, updateProfile } from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { deleteAccountSchema, profileUpdateSchema } from '../validators/auth.validator.js';

const router = Router();
router.use(protect);
router.get('/profile', getProfile);
router.put('/profile', validate(profileUpdateSchema), updateProfile);
router.delete('/account', validate(deleteAccountSchema), deleteAccount);
router.get('/export', exportData);

export default router;
