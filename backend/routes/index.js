import { Router } from 'express';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import taskRoutes from './taskRoutes.js';
import habitRoutes from './habitRoutes.js';
import goalRoutes from './goalRoutes.js';
import projectRoutes from './projectRoutes.js';
import focusRoutes from './focusRoutes.js';
import journalRoutes from './journalRoutes.js';
import noteRoutes from './noteRoutes.js';
import reviewRoutes from './reviewRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import aiRoutes from './aiRoutes.js';
import extrasRoutes from './extrasRoutes.js';

const router = Router();

router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    service: 'dayforge-api',
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/tasks', taskRoutes);
router.use('/habits', habitRoutes);
router.use('/goals', goalRoutes);
router.use('/projects', projectRoutes);
router.use('/focus', focusRoutes);
router.use('/journals', journalRoutes);
router.use('/notes', noteRoutes);
router.use('/reviews', reviewRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/ai', aiRoutes);
router.use('/extras', extrasRoutes);

export default router;
