import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Circle,
  Flame,
  Plus,
  Sparkles,
  Timer,
  CalendarClock,
  BookOpen,
  ArrowUpRight,
  ArrowDownRight,
  Repeat,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { aiAPI, analyticsAPI, habitAPI, taskAPI } from '../../services/api';
import { Card, Badge, Skeleton, EmptyState } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { ProgressRing } from '../../components/ui/ProgressRing';
import { LifeBalanceRadar } from '../../charts/LifeBalanceRadar';
import { TaskModal } from '../../components/modals/TaskModal';
import { formatMinutes, getGreeting, PRIORITY_META } from '../../utils/formatters';

export const DashboardPage = () => {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [aiInsight, setAiInsight] = useState(null);
  const [insightLoading, setInsightLoading] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await analyticsAPI.overview();
      setData(res.data.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleTask = async (task) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    try {
      await taskAPI.updateStatus(task._id, { status: nextStatus });
      if (nextStatus === 'completed') toast.success(`Completed "${task.title}"`);
      await Promise.all([load(), refreshUser()]);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleHabit = async (habit) => {
    try {
      await habitAPI.log(habit._id, { completed: !habit.completedToday });
      await Promise.all([load(), refreshUser()]);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveTask = async (payload) => {
    if (editingTask) {
      await taskAPI.update(editingTask._id, payload);
      toast.success('Task updated');
    } else {
      await taskAPI.create(payload);
      toast.success('Task created');
    }
    setEditingTask(null);
    load();
  };

  const fetchAIInsight = async () => {
    setInsightLoading(true);
    try {
      const res = await aiAPI.dailyInsight();
      setAiInsight(res.data.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setInsightLoading(false);
    }
  };

  const todayFormatted = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-20 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-80 lg:col-span-2" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  const dp = data?.dailyProgress || { totalScheduled: 0, completed: 0, pending: 0, skipped: 0, completionPercentage: 0 };
  const ws = data?.weeklySummary || { tasksCompleted: 0, completionRate: 0, habitConsistency: 0, focusedHours: 0, xpEarned: 0, deltas: {} };

  const Delta = ({ value, suffix = '' }) => {
    if (!value) return <span className="text-[11px] text-df-muted">Same as last week</span>;
    const positive = value > 0;
    return (
      <span className={`inline-flex items-center gap-0.5 text-[11px] ${positive ? 'text-df-success' : 'text-df-warning'}`}>
        {positive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
        {positive ? '+' : ''}{value}{suffix} vs last wk
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-df-muted">{todayFormatted}</p>
          <h1 className="text-2xl font-semibold tracking-tight text-df-text mt-0.5">
            {getGreeting()}, {user?.displayName || user?.fullName}
          </h1>
          <p className="text-sm text-df-muted mt-1">
            Focus on your top three priorities first. Small, steady execution compounds.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 rounded-lg bg-df-card border border-df-border text-xs">
            <span className="text-df-muted">Level </span>
            <span className="font-semibold text-df-text">{user?.level || 1}</span>
            <span className="mx-1.5 text-df-border">|</span>
            <span className="font-mono text-df-accent">{user?.xp || 0} XP</span>
          </div>
          <Button onClick={() => { setEditingTask(null); setTaskModalOpen(true); }}>
            <Plus className="w-4 h-4" /> Add Task
          </Button>
        </div>
      </div>

      {/* Quick Actions Bar */}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => navigate('/my-day?tab=tomorrow')}>
          <CalendarClock className="w-3.5 h-3.5" /> Plan Tomorrow
        </Button>
        <Button variant="secondary" size="sm" onClick={() => navigate('/focus')}>
          <Timer className="w-3.5 h-3.5" /> Start Focus
        </Button>
        <Button variant="secondary" size="sm" onClick={() => navigate('/habits')}>
          <Repeat className="w-3.5 h-3.5" /> Add Habit
        </Button>
        <Button variant="secondary" size="sm" onClick={() => navigate('/reviews')}>
          <BookOpen className="w-3.5 h-3.5" /> Write Journal
        </Button>
        <Button variant="secondary" size="sm" onClick={fetchAIInsight} loading={insightLoading}>
          <Sparkles className="w-3.5 h-3.5 text-df-accent" /> Generate AI Insight
        </Button>
      </div>

      {/* Opt-In AI Daily Insight Card (Never auto-called on render) */}
      {aiInsight && (
        <Card className="border-df-accent/30 bg-df-accent/5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-df-accent">
                <Sparkles className="w-3.5 h-3.5" /> Grok Daily Insight · {aiInsight.model}
              </div>
              <h3 className="text-sm font-semibold text-df-text">{aiInsight.headline}</h3>
              <p className="text-sm text-df-muted leading-relaxed">{aiInsight.insight}</p>
              <p className="text-xs text-df-text pt-1">
                <span className="font-medium text-df-accent">Suggested adjustment:</span> {aiInsight.focusRecommendation}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/ai-coach')}>Open Coach</Button>
          </div>
        </Card>
      )}

      {/* Weekly KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card padding="p-4">
          <p className="text-xs text-df-muted">Weekly Tasks Completed</p>
          <p className="text-2xl font-semibold text-df-text mt-1 tabular-nums">{ws.tasksCompleted}</p>
          <div className="mt-1"><Delta value={ws.deltas?.tasksCompleted} /></div>
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-df-muted">Weekly Completion Rate</p>
          <p className="text-2xl font-semibold text-df-text mt-1 tabular-nums">{ws.completionRate}%</p>
          <div className="mt-1"><Delta value={ws.deltas?.completionRate} suffix="%" /></div>
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-df-muted">Habit Consistency</p>
          <p className="text-2xl font-semibold text-df-text mt-1 tabular-nums">{ws.habitConsistency}%</p>
          <div className="mt-1"><Delta value={ws.deltas?.habitConsistency} suffix="%" /></div>
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-df-muted">Focused Hours</p>
          <p className="text-2xl font-semibold text-df-text mt-1 tabular-nums">{ws.focusedHours}h</p>
          <div className="mt-1"><Delta value={Math.round((ws.deltas?.focusMinutes || 0) / 60)} suffix="h" /></div>
        </Card>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Progress + Top 3 Priorities */}
        <Card className="lg:col-span-2 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-df-border">
            <div className="flex items-center gap-5">
              <ProgressRing percent={dp.completionPercentage} size={88} stroke={7} label="Today" />
              <div>
                <h2 className="text-base font-semibold text-df-text">Daily Progress</h2>
                <p className="text-xs text-df-muted mt-0.5">
                  {dp.completed} of {dp.totalScheduled} tasks completed · {dp.pending} pending · {dp.skipped} skipped
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <Badge>Consistency Score: {data?.consistency?.score ?? 0}/100</Badge>
                </div>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={() => navigate('/my-day')}>Open My Day</Button>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-medium uppercase tracking-wider text-df-muted">Today&apos;s Top Priorities</h3>
            </div>
            {data?.topPriorities?.length ? (
              <div className="space-y-2">
                {data.topPriorities.map((task) => {
                  const pMeta = PRIORITY_META[task.priority] || PRIORITY_META.medium;
                  return (
                    <div
                      key={task._id}
                      className="flex items-center justify-between gap-3 p-3 rounded-lg bg-df-surface/70 border border-df-border hover:border-df-accent/40 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <button onClick={() => toggleTask(task)} className="text-df-muted hover:text-df-accent shrink-0">
                          {task.status === 'completed' ? (
                            <CheckCircle2 className="w-5 h-5 text-df-success" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <p className={`text-sm font-medium truncate ${task.status === 'completed' ? 'line-through text-df-muted' : 'text-df-text'}`}>
                            {task.title}
                          </p>
                          <p className="text-xs text-df-muted">
                            {task.category} · {formatMinutes(task.estimatedDuration)}
                            {task.scheduledTime ? ` · ${task.scheduledTime}` : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-medium border ${pMeta.color}`}>
                          {pMeta.label}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => { setEditingTask(task); setTaskModalOpen(true); }}
                        >
                          Edit
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                title="No tasks scheduled for today"
                description="Add your top three priorities to establish clear momentum."
                action={<Button size="sm" onClick={() => setTaskModalOpen(true)}>Add First Task</Button>}
              />
            )}
          </div>
        </Card>

        {/* Habit Overview */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-df-text">Today&apos;s Habits</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/habits')}>View all</Button>
          </div>
          {data?.habitsToday?.length ? (
            <div className="space-y-2">
              {data.habitsToday.map((habit) => (
                <button
                  key={habit._id}
                  onClick={() => toggleHabit(habit)}
                  className={`w-full flex items-center justify-between gap-3 p-3 rounded-lg border text-left transition-colors ${
                    habit.completedToday
                      ? 'bg-emerald-500/8 border-emerald-500/25'
                      : 'bg-df-surface/70 border-df-border hover:border-df-accent/40'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {habit.completedToday ? (
                      <CheckCircle2 className="w-4 h-4 text-df-success shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-df-muted shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-df-text truncate">{habit.name}</p>
                      <p className="text-[11px] text-df-muted">Best: {habit.longestStreak}d</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 shrink-0">
                    <Flame className="w-3.5 h-3.5" /> {habit.currentStreak}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No active habits"
              description="Track daily habits like workouts, reading, or coding practice."
              action={<Button size="sm" variant="secondary" onClick={() => navigate('/habits')}>Create Habit</Button>}
            />
          )}
        </Card>
      </div>

      {/* Bottom Grid: Life Balance Radar + Upcoming Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-base font-semibold text-df-text">Life Balance Overview</h2>
              <p className="text-xs text-df-muted">Activity distribution across your development categories</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/analytics')}>Details</Button>
          </div>
          <LifeBalanceRadar categories={data?.lifeBalance || []} />
        </Card>

        <Card className="space-y-4">
          <h2 className="text-base font-semibold text-df-text">Upcoming Deadlines & Milestones</h2>
          <div className="space-y-3">
            {data?.upcomingDeadlines?.tasks?.map((t) => (
              <div key={t._id} className="flex items-center justify-between text-sm py-1.5 border-b border-df-border/60">
                <span className="text-df-text truncate">{t.title}</span>
                <Badge>Due {t.deadline}</Badge>
              </div>
            ))}
            {data?.upcomingDeadlines?.projects?.map((p) => (
              <div key={p._id} className="flex items-center justify-between text-sm py-1.5 border-b border-df-border/60">
                <span className="text-df-text truncate">Project: {p.name}</span>
                <Badge>{p.deadline}</Badge>
              </div>
            ))}
            {data?.upcomingDeadlines?.milestones?.map((m, idx) => (
              <div key={idx} className="flex items-center justify-between text-sm py-1.5 border-b border-df-border/60">
                <span className="text-df-text truncate">{m.milestoneTitle} ({m.goalTitle})</span>
                <Badge>{m.targetDate}</Badge>
              </div>
            ))}
            {!data?.upcomingDeadlines?.tasks?.length &&
              !data?.upcomingDeadlines?.projects?.length &&
              !data?.upcomingDeadlines?.milestones?.length && (
                <p className="text-xs text-df-muted py-6 text-center">No upcoming deadlines in the next two weeks.</p>
              )}
          </div>
        </Card>
      </div>

      <TaskModal
        open={taskModalOpen}
        onClose={() => { setTaskModalOpen(false); setEditingTask(null); }}
        onSave={handleSaveTask}
        initialTask={editingTask}
      />
    </div>
  );
};
