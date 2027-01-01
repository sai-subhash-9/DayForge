import Task from '../models/Task.js';
import TomorrowPlan from '../models/TomorrowPlan.js';
import Habit from '../models/Habit.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import { formatDateKey, addDaysToDateKey } from '../utils/dateUtils.js';
import { materializeRecurringTasksForDate } from '../services/tasks/recurrenceService.js';
import { recalcProjectProgress, transitionTaskStatus } from '../services/tasks/taskService.js';

export const getTasks = asyncHandler(async (req, res) => {
  const { date, startDate, endDate, status, priority, category, project, goal, search, sort } = req.query;

  // Materialize recurring tasks seamlessly when querying a specific day
  if (date) {
    await materializeRecurringTasksForDate(req.user._id, date);
  }

  const filter = { user: req.user._id };
  if (date) filter.scheduledDate = date;
  else if (startDate || endDate) {
    filter.scheduledDate = {};
    if (startDate) filter.scheduledDate.$gte = startDate;
    if (endDate) filter.scheduledDate.$lte = endDate;
  }
  if (status && status !== 'all') filter.status = status;
  if (priority && priority !== 'all') filter.priority = priority;
  if (category && category !== 'all') filter.category = category;
  if (project) filter.project = project;
  if (goal) filter.goal = goal;
  if (search) {
    const regex = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { tags: regex }];
  }

  let sortObj = { isTopThree: -1, order: 1, createdAt: -1 };
  if (sort === 'priority') sortObj = { priority: 1, scheduledDate: 1 };
  else if (sort === 'deadline') sortObj = { deadline: 1, createdAt: -1 };
  else if (sort === 'duration') sortObj = { estimatedDuration: -1 };

  const tasks = await Task.find(filter)
    .populate('project', 'name status')
    .populate('goal', 'title progressPercentage')
    .sort(sortObj);

  return sendSuccess(res, { tasks });
});

export const createTask = asyncHandler(async (req, res) => {
  const data = { ...req.body, user: req.user._id };
  if (!data.scheduledDate) {
    data.scheduledDate = formatDateKey(new Date(), req.user.timezone);
  }
  if (data.project === '') data.project = null;
  if (data.goal === '') data.goal = null;

  const task = await Task.create(data);
  if (task.project) await recalcProjectProgress(task.project, req.user._id);

  return sendCreated(res, { task }, 'Task created');
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) throw new AppError('Task not found', 404, 'TASK_NOT_FOUND');

  const prevProject = task.project;
  Object.assign(task, req.body);
  if (req.body.project === '') task.project = null;
  if (req.body.goal === '') task.goal = null;

  await task.save();
  if (prevProject) await recalcProjectProgress(prevProject, req.user._id);
  if (task.project && String(task.project) !== String(prevProject)) {
    await recalcProjectProgress(task.project, req.user._id);
  }

  return sendSuccess(res, { task }, 'Task updated');
});

export const updateTaskStatus = asyncHandler(async (req, res) => {
  const result = await transitionTaskStatus(req.user._id, req.params.id, req.body);
  return sendSuccess(res, result, 'Task status updated');
});

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!task) throw new AppError('Task not found', 404, 'TASK_NOT_FOUND');
  if (task.project) await recalcProjectProgress(task.project, req.user._id);
  return sendSuccess(res, null, 'Task deleted');
});

export const duplicateTask = asyncHandler(async (req, res) => {
  const source = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!source) throw new AppError('Task not found', 404, 'TASK_NOT_FOUND');

  const copy = await Task.create({
    user: req.user._id,
    title: `${source.title} (Copy)`,
    description: source.description,
    category: source.category,
    priority: source.priority,
    estimatedDuration: source.estimatedDuration,
    scheduledDate: source.scheduledDate,
    scheduledTime: source.scheduledTime,
    deadline: source.deadline,
    notes: source.notes,
    tags: source.tags,
    subtasks: source.subtasks.map((s) => ({ title: s.title, completed: false })),
    project: source.project,
    goal: source.goal,
    status: 'pending',
  });

  return sendCreated(res, { task: copy }, 'Task duplicated');
});

export const reorderTasks = asyncHandler(async (req, res) => {
  const { orderedIds } = req.body;
  const ops = orderedIds.map((id, idx) => ({
    updateOne: {
      filter: { _id: id, user: req.user._id },
      update: { $set: { order: idx } },
    },
  }));
  await Task.bulkWrite(ops);
  return sendSuccess(res, null, 'Task order updated');
});

export const bulkOperateTasks = asyncHandler(async (req, res) => {
  const { taskIds, action, scheduledDate, priority } = req.body;

  if (action === 'delete') {
    await Task.deleteMany({ _id: { $in: taskIds }, user: req.user._id });
    return sendSuccess(res, null, 'Tasks deleted');
  }
  if (action === 'complete') {
    for (const id of taskIds) {
      await transitionTaskStatus(req.user._id, id, { status: 'completed' }).catch(() => {});
    }
    return sendSuccess(res, null, 'Tasks marked complete');
  }
  if (action === 'reschedule' && scheduledDate) {
    await Task.updateMany(
      { _id: { $in: taskIds }, user: req.user._id },
      { $set: { scheduledDate, status: 'rescheduled' } }
    );
    return sendSuccess(res, null, 'Tasks rescheduled');
  }
  if (action === 'set_priority' && priority) {
    await Task.updateMany({ _id: { $in: taskIds }, user: req.user._id }, { $set: { priority } });
    return sendSuccess(res, null, 'Priority updated');
  }
  if (action === 'skip') {
    await Task.updateMany({ _id: { $in: taskIds }, user: req.user._id }, { $set: { status: 'skipped' } });
    return sendSuccess(res, null, 'Tasks skipped');
  }
  throw new AppError('Invalid bulk action', 400, 'INVALID_BULK_ACTION');
});

// ── Tomorrow Planner ───────────────────────────────────────────────────────────
export const getTomorrowPlan = asyncHandler(async (req, res) => {
  const todayKey = formatDateKey(new Date(), req.user.timezone);
  const dateKey = req.query.dateKey || addDaysToDateKey(todayKey, 1);

  await materializeRecurringTasksForDate(req.user._id, dateKey);

  const [plan, scheduledTasks, unfinishedToday, activeHabits] = await Promise.all([
    TomorrowPlan.findOne({ user: req.user._id, dateKey }),
    Task.find({ user: req.user._id, scheduledDate: dateKey }).sort({ isTopThree: -1, order: 1 }),
    Task.find({
      user: req.user._id,
      scheduledDate: todayKey,
      status: { $in: ['pending', 'in_progress'] },
    }),
    Habit.find({ user: req.user._id, status: 'active' }),
  ]);

  const estimatedTotalMinutes = scheduledTasks.reduce((sum, t) => sum + (t.estimatedDuration || 0), 0);
  const availableMinutes = (req.user.dailyAvailableHours || 8) * 60;
  const isOverloaded = estimatedTotalMinutes > availableMinutes;

  return sendSuccess(res, {
    dateKey,
    plan,
    tasks: scheduledTasks,
    unfinishedToday,
    activeHabits,
    workload: {
      estimatedTotalMinutes,
      availableMinutes,
      isOverloaded,
      overloadMinutes: Math.max(0, estimatedTotalMinutes - availableMinutes),
    },
  });
});

export const saveTomorrowPlan = asyncHandler(async (req, res) => {
  const { dateKey, dailyIntention, notes, topThreeTaskIds, selectedHabitIds } = req.body;

  // Update isTopThree flags for the target date
  await Task.updateMany({ user: req.user._id, scheduledDate: dateKey }, { $set: { isTopThree: false } });
  if (topThreeTaskIds?.length) {
    await Task.updateMany(
      { _id: { $in: topThreeTaskIds.slice(0, 3) }, user: req.user._id, scheduledDate: dateKey },
      { $set: { isTopThree: true } }
    );
  }

  const tasks = await Task.find({ user: req.user._id, scheduledDate: dateKey });
  const estimatedTotalMinutes = tasks.reduce((sum, t) => sum + (t.estimatedDuration || 0), 0);
  const availableMinutes = (req.user.dailyAvailableHours || 8) * 60;

  const plan = await TomorrowPlan.findOneAndUpdate(
    { user: req.user._id, dateKey },
    {
      user: req.user._id,
      dateKey,
      dailyIntention,
      notes,
      topThreeTaskIds: topThreeTaskIds || [],
      selectedHabitIds: selectedHabitIds || [],
      estimatedTotalMinutes,
      availableMinutes,
    },
    { upsert: true, new: true }
  );

  return sendSuccess(res, { plan }, 'Tomorrow plan saved');
});

export const carryForwardTasks = asyncHandler(async (req, res) => {
  const { taskIds, targetDateKey } = req.body;
  const updated = await Task.updateMany(
    { _id: { $in: taskIds }, user: req.user._id, status: { $in: ['pending', 'in_progress'] } },
    { $set: { scheduledDate: targetDateKey, status: 'pending' } }
  );
  return sendSuccess(res, { modifiedCount: updated.modifiedCount }, 'Unfinished tasks carried forward');
});
