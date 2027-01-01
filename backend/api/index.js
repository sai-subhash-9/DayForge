import { connectDB } from '../config/db.js';
import { ensureAchievementCatalogSeeded } from '../services/gamification/gamificationService.js';
import app from '../app.js';

let dbReadyPromise = null;

const ensureReady = async () => {
  if (!dbReadyPromise) {
    dbReadyPromise = connectDB()
      .then(() => ensureAchievementCatalogSeeded())
      .catch((err) => {
        dbReadyPromise = null;
        throw err;
      });
  }
  return dbReadyPromise;
};

export default async function handler(req, res) {
  await ensureReady();
  return app(req, res);
}
