import Task from '../../models/Task.js';
import Project from '../../models/Project.js';
import { AppError } from '../../utils/AppError.js';
import {
  awardXP,
  evaluateAchievementsAndBests,
  getTaskXpAmount,
} from '../gamification/gamificationService.js';

export const recalcProjectProgress = async (projectId, userId) => {
  if (!projectId) return;
  const project = await Project.findOne({ _id: projectId, user: userId });
  if (!project) return;
  const [totalTasks, completedTasks] = await Promise.all([
    Task.countDocuments({ user: userId, project: projectId }),
    Task.countDocuments({ user: userId, project: projectId, status: 'completed' }),
  ]);
  const totalMilestones = project.milestones.length;
  const doneMilestones = project.milestones.filter((m) => m.completed).length;
  const totalUnits = totalTasks + totalMilestones;
  const doneUnits = completedTasks + doneMilestones;
  project.progressPercentage = totalUnits > 0 ? Math.round((doneUnits / totalUnits) * 100) : 0;
  await project.save();
};

export const transitionTaskStatus = async (userId, taskId, { status, actualDuration, scheduledDate }) => {
  const task = await Task.findOne({ _id: taskId, user: userId });
  if (!task) throw new AppError('Task not found', 404, 'TASK_NOT_FOUND');

  task.status = status;
  if (typeof actualDuration === 'number') task.actualDuration = actualDuration;
  if (scheduledDate) task.scheduledDate = scheduledDate;

  let xpResult = null;
  if (status === 'completed') {
    task.completedAt = task.completedAt || new Date();
    if (!task.xpAwarded) {
      task.xpAwarded = true;
      xpResult = await awardXP(userId, getTaskXpAmount(task.priority));
    }
  } else {
    task.completedAt = null;
  }

  await task.save();
  if (task.project) await recalcProjectProgress(task.project, userId);

  let unlockedAchievements = [];
  if (status === 'completed') {
    unlockedAchievements = await evaluateAchievementsAndBests(userId);
  }

  return { task, xpResult, unlockedAchievements };
};
