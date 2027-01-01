import Goal from '../models/Goal.js';
import Task from '../models/Task.js';
import Habit from '../models/Habit.js';
import Project from '../models/Project.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { sendCreated, sendSuccess } from '../utils/response.js';

export const getGoals = asyncHandler(async (req, res) => {
  const goals = await Goal.find({ user: req.user._id }).sort({ status: 1, targetDate: 1 });
  const [tasks, habits, projects] = await Promise.all([
    Task.find({ user: req.user._id, goal: { $ne: null } }).select('title status goal'),
    Habit.find({ user: req.user._id, goal: { $ne: null } }).select('name currentStreak goal'),
    Project.find({ user: req.user._id, goal: { $ne: null } }).select('name progressPercentage status goal'),
  ]);

  const enriched = goals.map((g) => {
    const gid = String(g._id);
    return {
      ...g.toObject(),
      linkedTasks: tasks.filter((t) => String(t.goal) === gid),
      linkedHabits: habits.filter((h) => String(h.goal) === gid),
      linkedProjects: projects.filter((p) => String(p.goal) === gid),
    };
  });

  return sendSuccess(res, { goals: enriched });
});

export const createGoal = asyncHandler(async (req, res) => {
  const goal = await Goal.create({ ...req.body, user: req.user._id });
  return sendCreated(res, { goal }, 'Goal created');
});

export const updateGoal = asyncHandler(async (req, res) => {
  const goal = await Goal.findOne({ _id: req.params.id, user: req.user._id });
  if (!goal) throw new AppError('Goal not found', 404, 'GOAL_NOT_FOUND');

  Object.assign(goal, req.body);
  await goal.save();
  return sendSuccess(res, { goal }, 'Goal updated');
});

export const deleteGoal = asyncHandler(async (req, res) => {
  const goal = await Goal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!goal) throw new AppError('Goal not found', 404, 'GOAL_NOT_FOUND');
  await Promise.all([
    Task.updateMany({ user: req.user._id, goal: goal._id }, { $set: { goal: null } }),
    Habit.updateMany({ user: req.user._id, goal: goal._id }, { $set: { goal: null } }),
    Project.updateMany({ user: req.user._id, goal: goal._id }, { $set: { goal: null } }),
  ]);
  return sendSuccess(res, null, 'Goal deleted');
});
