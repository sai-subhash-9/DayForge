import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Circle,
  Plus,
  Copy,
  Trash2,
  LayoutList,
  Kanban,
  AlertTriangle,
  ArrowRight,
  Star,
} from 'lucide-react';
import { taskAPI, projectAPI, goalAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { Card, Badge, EmptyState } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { TaskModal } from '../../components/modals/TaskModal';
import { addDaysKey, formatMinutes, getTodayKey, PRIORITY_META } from '../../utils/formatters';

export const MyDayPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'tomorrow' ? 'tomorrow' : 'today';

  const { user, refreshUser } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState(initialTab);
  const [selectedDate, setSelectedDate] = useState(getTodayKey());
  const [viewMode, setViewMode] = useState('list');
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [goals, setGoals] = useState([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  // Tomorrow Planner state
  const tomorrowKey = addDaysKey(getTodayKey(), 1);
  const [tomorrowData, setTomorrowData] = useState(null);
  const [intention, setIntention] = useState('');
  const [planNotes, setPlanNotes] = useState('');
  const [topThreeIds, setTopThreeIds] = useState([]);
  const [carryIds, setCarryIds] = useState([]);

  const loadDay = useCallback(async () => {
    try {
      const [tRes, pRes, gRes] = await Promise.all([
        taskAPI.list({ date: selectedDate, search: search || undefined }),
        projectAPI.list(),
        goalAPI.list(),
      ]);
      setTasks(tRes.data.data.tasks);
      setProjects(pRes.data.data.projects);
      setGoals(gRes.data.data.goals);
    } catch (err) {
      toast.error(err.message);
    }
  }, [selectedDate, search, toast]);

  const loadTomorrow = useCallback(async () => {
    try {
      const res = await taskAPI.getTomorrowPlan(tomorrowKey);
      const d = res.data.data;
      setTomorrowData(d);
      setIntention(d.plan?.dailyIntention || '');
      setPlanNotes(d.plan?.notes || '');
      setTopThreeIds((d.tasks || []).filter((t) => t.isTopThree).map((t) => t._id));
    } catch (err) {
      toast.error(err.message);
    }
  }, [tomorrowKey, toast]);

  useEffect(() => {
    if (tab === 'today') loadDay();
    else loadTomorrow();
  }, [tab, loadDay, loadTomorrow]);

  const switchTab = (next) => {
    setTab(next);
    setSearchParams(next === 'tomorrow' ? { tab: 'tomorrow' } : {});
  };

  const handleSaveTask = async (payload) => {
    if (editingTask) {
      await taskAPI.update(editingTask._id, payload);
      toast.success('Task updated');
    } else {
      await taskAPI.create({
        ...payload,
        scheduledDate: tab === 'tomorrow' ? tomorrowKey : payload.scheduledDate || selectedDate,
      });
      toast.success('Task added');
    }
    setEditingTask(null);
    tab === 'today' ? loadDay() : loadTomorrow();
  };

  const changeStatus = async (task, status) => {
    await taskAPI.updateStatus(task._id, { status });
    if (status === 'completed') toast.success(`Completed "${task.title}"`);
    await Promise.all([loadDay(), refreshUser()]);
  };

  const handleDuplicate = async (id) => {
    await taskAPI.duplicate(id);
    toast.success('Task duplicated');
    loadDay();
  };

  const handleDelete = async (id) => {
    await taskAPI.remove(id);
    toast.success('Task deleted');
    tab === 'today' ? loadDay() : loadTomorrow();
  };

  const handleSaveTomorrowPlan = async () => {
    try {
      await taskAPI.saveTomorrowPlan({
        dateKey: tomorrowKey,
        dailyIntention: intention,
        notes: planNotes,
        topThreeTaskIds: topThreeIds.slice(0, 3),
        selectedHabitIds: (tomorrowData?.activeHabits || []).map((h) => h._id),
      });
      toast.success('Tomorrow plan saved');
      loadTomorrow();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCarryForward = async () => {
    if (!carryIds.length) return;
    try {
      await taskAPI.carryForward({ taskIds: carryIds, targetDateKey: tomorrowKey });
      toast.success(`Carried ${carryIds.length} unfinished task(s) to tomorrow`);
      setCarryIds([]);
      loadTomorrow();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const plannedMins = tasks.reduce((s, t) => s + (t.estimatedDuration || 0), 0);
  const actualMins = tasks.reduce((s, t) => s + (t.actualDuration || 0), 0);
  const availableMins = (user?.dailyAvailableHours || 8) * 60;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-df-text">My Day & Tomorrow Planner</h1>
          <p className="text-sm text-df-muted">Execute today with clarity and intentionally design tomorrow.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-df-surface border border-df-border p-0.5">
            <button
              onClick={() => switchTab('today')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${tab === 'today' ? 'bg-df-card text-df-text shadow-sm' : 'text-df-muted'}`}
            >
              Daily Execution
            </button>
            <button
              onClick={() => switchTab('tomorrow')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${tab === 'tomorrow' ? 'bg-df-card text-df-text shadow-sm' : 'text-df-muted'}`}
            >
              Tomorrow Planner
            </button>
          </div>
          <Button onClick={() => { setEditingTask(null); setModalOpen(true); }}>
            <Plus className="w-4 h-4" /> Add Task
          </Button>
        </div>
      </div>

      {tab === 'today' ? (
        <>
          {/* Controls & Workload Bar */}
          <Card padding="p-4" className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="h-9 px-3 rounded-lg bg-df-surface border border-df-border text-sm text-df-text"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter day tasks..."
                className="h-9 px-3 rounded-lg bg-df-surface border border-df-border text-sm text-df-text w-48"
              />
              <div className="inline-flex rounded-lg bg-df-surface border border-df-border p-0.5">
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-1.5 rounded-md ${viewMode === 'list' ? 'bg-df-card text-df-text' : 'text-df-muted'}`}
                  title="List view"
                >
                  <LayoutList className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('kanban')}
                  className={`p-1.5 rounded-md ${viewMode === 'kanban' ? 'bg-df-card text-df-text' : 'text-df-muted'}`}
                  title="Kanban view"
                >
                  <Kanban className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <div>
                <span className="text-df-muted">Planned: </span>
                <span className={`font-medium ${plannedMins > availableMins ? 'text-df-warning' : 'text-df-text'}`}>
                  {formatMinutes(plannedMins)}
                </span>
                <span className="text-df-muted"> / {formatMinutes(availableMins)}</span>
              </div>
              <div>
                <span className="text-df-muted">Actual: </span>
                <span className="font-medium text-df-accent">{formatMinutes(actualMins)}</span>
              </div>
            </div>
          </Card>

          {/* List or Kanban View */}
          {viewMode === 'list' ? (
            <div className="space-y-2.5">
              {tasks.length === 0 ? (
                <EmptyState
                  title="No tasks scheduled for this date"
                  description="Add tasks or switch to Tomorrow Planner to schedule ahead."
                  action={<Button size="sm" onClick={() => setModalOpen(true)}>Add Task</Button>}
                />
              ) : (
                tasks.map((task) => {
                  const pMeta = PRIORITY_META[task.priority] || PRIORITY_META.medium;
                  return (
                    <Card key={task._id} padding="p-4" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          onClick={() => changeStatus(task, task.status === 'completed' ? 'pending' : 'completed')}
                          className="mt-0.5 text-df-muted hover:text-df-accent"
                        >
                          {task.status === 'completed' ? (
                            <CheckCircle2 className="w-5 h-5 text-df-success" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className={`text-sm font-medium ${task.status === 'completed' ? 'line-through text-df-muted' : 'text-df-text'}`}>
                              {task.title}
                            </p>
                            {task.isTopThree && <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />}
                            <span className={`px-2 py-0.5 rounded text-[11px] border ${pMeta.color}`}>{pMeta.label}</span>
                            <Badge>{task.category}</Badge>
                          </div>
                          <p className="text-xs text-df-muted mt-1">
                            Est. {formatMinutes(task.estimatedDuration)}
                            {task.actualDuration > 0 ? ` · Actual ${formatMinutes(task.actualDuration)}` : ''}
                            {task.scheduledTime ? ` · ${task.scheduledTime}` : ''}
                            {task.project?.name ? ` · Project: ${task.project.name}` : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <select
                          value={task.status}
                          onChange={(e) => changeStatus(task, e.target.value)}
                          className="h-8 px-2 rounded-md bg-df-surface border border-df-border text-xs text-df-text"
                        >
                          <option value="pending">Pending</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                          <option value="skipped">Skipped</option>
                          <option value="rescheduled">Rescheduled</option>
                        </select>
                        <Button variant="ghost" size="sm" onClick={() => { setEditingTask(task); setModalOpen(true); }}>Edit</Button>
                        <button onClick={() => handleDuplicate(task._id)} className="p-1.5 text-df-muted hover:text-df-text" title="Duplicate">
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleDelete(task._id)} className="p-1.5 text-df-muted hover:text-df-danger" title="Delete">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </Card>
                  );
                })
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { key: 'pending', label: 'Pending' },
                { key: 'in_progress', label: 'In Progress' },
                { key: 'completed', label: 'Completed' },
              ].map((col) => (
                <Card key={col.key} padding="p-4" className="space-y-3 bg-df-surface/40">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-df-muted">{col.label}</h3>
                    <Badge>{tasks.filter((t) => t.status === col.key).length}</Badge>
                  </div>
                  <div className="space-y-2">
                    {tasks
                      .filter((t) => t.status === col.key)
                      .map((task) => (
                        <div key={task._id} className="p-3 rounded-lg bg-df-card border border-df-border space-y-2">
                          <p className="text-sm font-medium text-df-text">{task.title}</p>
                          <div className="flex items-center justify-between text-xs text-df-muted">
                            <span>{formatMinutes(task.estimatedDuration)}</span>
                            <select
                              value={task.status}
                              onChange={(e) => changeStatus(task, e.target.value)}
                              className="h-7 px-1.5 rounded bg-df-surface border border-df-border text-[11px]"
                            >
                              <option value="pending">Pending</option>
                              <option value="in_progress">In Progress</option>
                              <option value="completed">Completed</option>
                              <option value="skipped">Skipped</option>
                            </select>
                          </div>
                        </div>
                      ))}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      ) : (
        /* Tomorrow Planner */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            {tomorrowData?.workload?.isOverloaded && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-300 text-sm">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">Planned workload exceeds your available hours</p>
                  <p className="text-xs opacity-90 mt-0.5">
                    You scheduled {formatMinutes(tomorrowData.workload.estimatedTotalMinutes)} against{' '}
                    {formatMinutes(tomorrowData.workload.availableMinutes)} available (over by{' '}
                    {formatMinutes(tomorrowData.workload.overloadMinutes)}). Consider deferring lower-priority tasks.
                  </p>
                </div>
              </div>
            )}

            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-df-text">Plan for {tomorrowKey}</h2>
                  <p className="text-xs text-df-muted">
                    Workload: {formatMinutes(tomorrowData?.workload?.estimatedTotalMinutes || 0)} /{' '}
                    {formatMinutes(tomorrowData?.workload?.availableMinutes || availableMins)}
                  </p>
                </div>
                <Button size="sm" onClick={() => setModalOpen(true)}><Plus className="w-3.5 h-3.5" /> Add Task</Button>
              </div>

              <Input
                label="Daily Intention"
                placeholder="What will make tomorrow a meaningful success?"
                value={intention}
                onChange={(e) => setIntention(e.target.value)}
              />

              <div className="space-y-2">
                <label className="block text-xs font-medium text-df-muted">
                  Scheduled Tasks (star up to 3 Top Priorities)
                </label>
                {tomorrowData?.tasks?.length ? (
                  tomorrowData.tasks.map((t) => {
                    const isTop = topThreeIds.includes(t._id);
                    return (
                      <div key={t._id} className="flex items-center justify-between p-3 rounded-lg bg-df-surface border border-df-border">
                        <div className="flex items-center gap-2.5">
                          <button
                            onClick={() =>
                              setTopThreeIds((prev) =>
                                prev.includes(t._id)
                                  ? prev.filter((id) => id !== t._id)
                                  : prev.length < 3
                                  ? [...prev, t._id]
                                  : prev
                              )
                            }
                            className="text-df-muted hover:text-amber-400"
                            title="Toggle Top 3 Priority"
                          >
                            <Star className={`w-4 h-4 ${isTop ? 'text-amber-400 fill-amber-400' : ''}`} />
                          </button>
                          <div>
                            <p className="text-sm font-medium text-df-text">{t.title}</p>
                            <p className="text-xs text-df-muted">{t.category} · {formatMinutes(t.estimatedDuration)}</p>
                          </div>
                        </div>
                        <button onClick={() => handleDelete(t._id)} className="text-df-muted hover:text-df-danger">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-df-muted py-4 text-center">No tasks scheduled for tomorrow yet.</p>
                )}
              </div>

              <Textarea
                label="Planning Notes"
                rows={2}
                placeholder="Key blockers to avoid or prep steps..."
                value={planNotes}
                onChange={(e) => setPlanNotes(e.target.value)}
              />

              <div className="flex justify-end">
                <Button onClick={handleSaveTomorrowPlan}>Save Tomorrow Plan</Button>
              </div>
            </Card>
          </div>

          {/* Carry Forward Unfinished Tasks */}
          <Card className="space-y-4">
            <h3 className="text-sm font-semibold text-df-text">Carry Forward Unfinished Tasks</h3>
            <p className="text-xs text-df-muted">
              Select unfinished tasks from today to explicitly move to {tomorrowKey}.
            </p>
            {tomorrowData?.unfinishedToday?.length ? (
              <>
                <div className="space-y-2">
                  {tomorrowData.unfinishedToday.map((t) => (
                    <label
                      key={t._id}
                      className="flex items-start gap-2.5 p-2.5 rounded-lg bg-df-surface border border-df-border text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={carryIds.includes(t._id)}
                        onChange={(e) =>
                          setCarryIds((prev) =>
                            e.target.checked ? [...prev, t._id] : prev.filter((id) => id !== t._id)
                          )
                        }
                      />
                      <div>
                        <p className="font-medium text-df-text">{t.title}</p>
                        <p className="text-df-muted">{formatMinutes(t.estimatedDuration)}</p>
                      </div>
                    </label>
                  ))}
                </div>
                <Button
                  variant="secondary"
                  className="w-full"
                  disabled={!carryIds.length}
                  onClick={handleCarryForward}
                >
                  Move Selected to Tomorrow <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </>
            ) : (
              <p className="text-xs text-df-muted py-6 text-center">No unfinished tasks from today.</p>
            )}
          </Card>
        </div>
      )}

      <TaskModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditingTask(null); }}
        onSave={handleSaveTask}
        initialTask={editingTask}
        defaultDate={tab === 'tomorrow' ? tomorrowKey : selectedDate}
        projects={projects}
        goals={goals}
      />
    </div>
  );
};
