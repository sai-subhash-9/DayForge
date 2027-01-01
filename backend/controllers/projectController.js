import Project from '../models/Project.js';
import Task from '../models/Task.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import { recalcProjectProgress } from '../services/tasks/taskService.js';
import {
  awardXP,
  evaluateAchievementsAndBests,
  XP_REWARDS,
} from '../services/gamification/gamificationService.js';

export const getProjects = asyncHandler(async (req, res) => {
  const projects = await Project.find({ user: req.user._id })
    .populate('goal', 'title')
    .sort({ status: 1, deadline: 1 });
  const tasks = await Task.find({ user: req.user._id, project: { $ne: null } }).sort({ order: 1, createdAt: 1 });

  const enriched = projects.map((p) => ({
    ...p.toObject(),
    tasks: tasks.filter((t) => String(t.project) === String(p._id)),
  }));

  return sendSuccess(res, { projects: enriched });
});

export const createProject = asyncHandler(async (req, res) => {
  const data = { ...req.body, user: req.user._id };
  if (data.goal === '') data.goal = null;
  const project = await Project.create(data);
  await recalcProjectProgress(project._id, req.user._id);
  const fresh = await Project.findById(project._id);
  return sendCreated(res, { project: fresh }, 'Project created');
});

export const updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
  if (!project) throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');

  // Award XP for newly completed project milestones (preventing duplicates)
  const prevMilestoneMap = new Map(project.milestones.map((m) => [String(m._id), m]));
  if (Array.isArray(req.body.milestones)) {
    for (const incoming of req.body.milestones) {
      const prev = incoming._id ? prevMilestoneMap.get(String(incoming._id)) : null;
      if (incoming.completed && (!prev || !prev.xpAwarded)) {
        incoming.completedAt = incoming.completedAt || new Date();
        incoming.xpAwarded = true;
        await awardXP(req.user._id, XP_REWARDS.PROJECT_MILESTONE);
      } else if (prev?.xpAwarded) {
        incoming.xpAwarded = true;
      }
    }
  }

  Object.assign(project, req.body);
  if (req.body.goal === '') project.goal = null;
  await project.save();
  await recalcProjectProgress(project._id, req.user._id);

  if (project.status === 'completed') {
    await evaluateAchievementsAndBests(req.user._id);
  }

  const fresh = await Project.findById(project._id);
  return sendSuccess(res, { project: fresh }, 'Project updated');
});

export const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!project) throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
  await Task.updateMany({ user: req.user._id, project: project._id }, { $set: { project: null } });
  return sendSuccess(res, null, 'Project deleted');
});
