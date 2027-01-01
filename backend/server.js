import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import app from './app.js';
import { ensureAchievementCatalogSeeded } from './services/gamification/gamificationService.js';
import { startRecurringTasksJob } from './jobs/recurringTasksJob.js';

const start = async () => {
  await connectDB();
  await ensureAchievementCatalogSeeded();
  startRecurringTasksJob();

  const server = app.listen(env.port, () => {
    console.log(`[DAYFORGE] API running on port ${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async () => {
    console.log('[DAYFORGE] Shutting down gracefully...');
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
};

start().catch((err) => {
  console.error('[DAYFORGE] Failed to start server:', err);
  process.exit(1);
});
