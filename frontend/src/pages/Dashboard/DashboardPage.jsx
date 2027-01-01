import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Circle,
  Flame,
  Plus,
  Sparkles,
  Timer,
  CalendarClock,
  NotebookPen,
  Feather,
  ArrowUpRight,
  ArrowDownRight,
  CornerDownLeft,
  ChevronRight,
  Star,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { aiAPI, analyticsAPI, habitAPI, journalAPI, noteAPI, taskAPI } from '../../services/api';
import { Card, Badge, Skeleton, EmptyState } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { ProgressRing } from '../../components/ui/ProgressRing';
import { LifeBalanceRadar } from '../../charts/LifeBalanceRadar';
import { TaskModal } from '../../components/modals/TaskModal';
import { formatMinutes, getGreeting, getTodayKey, PRIORITY_META } from '../../utils/formatters';

export const DashboardPage = () => {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [recentNotes, setRecentNotes] = useState([]);
  const [latestMemory, setLatestMemory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickAdding, setQuickAdding] = useState(false);
  const [poppedIds, setPoppedIds] = useState({});
  const [aiInsight, setAiInsight] = useState(null);
  const [insightLoading, setInsightLoading] = useState(false);

  const load = useCallback(async () => {
    try {
      const [overviewRes, notesRes, journalRes] = await Promise.all([
        analyticsAPI.overview(),
        noteAPI.list({ limit: 3 }).catch(() => ({ data: { data: { notes: [] } } })),
        journalAPI.list({}).catch(() => ({ data: { data: { entries: [] } } })),
      ]);
      setData(overviewRes.data.data);
      setRecentNotes((notesRes.data?.data?.notes || []).slice(0, 3));
      setLatestMemory((journalRes.data?.data?.entries || [])[0] || null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const triggerPop = (id) => {
    setPoppedIds((prev) => ({ ...prev, [id]: true }));
    setTimeout(() => setPoppedIds((prev) => ({ ...prev, [id]: false })), 350);
  };

  const toggleTask = async (task) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    if (nextStatus === 'completed') triggerPop(task._id);
    try {
      await taskAPI.updateStatus(task._id, { status: nextStatus });
      if (nextStatus === 'completed') toast.success(`Done · "${task.title}"`);
      await Promise.all([load(), refreshUser()]);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleHabit = async (habit) => {
    if (!habit.completedToday) triggerPop(habit._id);
    try {
      await habitAPI.log(habit._id, { completed: !habit.completedToday });
      await Promise.all([load(), refreshUser()]);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleQuickInlineAdd = async (e) => {
    e.preventDefault();
    const title = quickTitle.trim();
    if (!title) return;
    setQuickAdding(true);
    try {
      await taskAPI.create({
        title,
        scheduledDate: getTodayKey(),
        priority: 'medium',
        estimatedDuration: 30,
      });
      setQuickTitle('');
      toast.success('Added to today');
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setQuickAdding(false);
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
  });

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24" />)}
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

  const xp = user?.xp || 0;
  const level = user?.level || 1;
  const xpIntoLevel = xp % 200;
  const xpPercent = Math.min(100, Math.round((xpIntoLevel / 200) * 100));

  const bestStreak = (data?.habitsToday || []).reduce((max, h) => Math.max(max, h.currentStreak || 0), 0);

  const Delta = ({ value, suffix = '' }) => {
    if (!value) return <span className="text-[11px] text-df-muted">Steady vs last wk</span>;
    const positive = value > 0;
    return (
      <span className={`inline-flex items-center gap-0.5 text-[11px] font-medium ${positive ? 'text-df-success' : 'text-df-secondary'}`}>
        {positive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
        {positive ? '+' : ''}{value}{suffix} vs last wk
      </span>
    );
  };

  const quickActions = [
    { label: 'Study Notes', desc: 'Paste & summarize', icon: NotebookPen, accent: 'text-df-accent bg-df-accentSoft', onClick: () => navigate('/notes') },
    { label: 'Diary Entry', desc: 'Save a moment', icon: Feather, accent: 'text-df-secondary bg-df-secondary/12', onClick: () => navigate('/diary') },
    { label: 'Start Focus', desc: 'Deep work timer', icon: Timer, accent: 'text-amber-700 dark:text-amber-300 bg-amber-500/12', onClick: () => navigate('/focus') },
    { label: 'Plan Tomorrow', desc: 'Shape the day', icon: CalendarClock, accent: 'text-sky-700 dark:text-sky-300 bg-sky-500/12', onClick: () => navigate('/my-day?tab=tomorrow') },
    { label: insightLoading ? 'Thinking...' : 'AI Insight', desc: 'Gemini reflection', icon: Sparkles, accent: 'text-df-accent bg-df-accentSoft', onClick: fetchAIInsight },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      {/* Editorial Greeting + XP Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2 border-b border-df-border/70">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-df-accent">
            {todayFormatted}
          </p>
          <h1 className="font-serif text-3xl sm:text-[34px] font-semibold tracking-tight text-df-text leading-tight mt-1">
            {getGreeting()}, {user?.displayName || user?.fullName}
          </h1>
          <p className="text-sm text-df-muted mt-1">
            Small, honest progress today beats perfection tomorrow.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {/* Momentum XP Card */}
          <div className="px-3.5 py-2 rounded-xl bg-df-card border border-df-border df-paper-shadow flex-1 min-w-[150px] sm:flex-none sm:min-w-[180px]">
            <div className="flex items-center justify-between text-[11px] mb-1.5">
              <span className="font-semibold text-df-text">Level {level}</span>
              <span className="font-mono text-df-accent">{xp} XP</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-df-surface overflow-hidden">
              <div
                className="h-full rounded-full bg-df-accent transition-all duration-500"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
          </div>

          {bestStreak > 0 && (
            <div className="px-3 py-2 rounded-xl bg-df-secondary/10 border border-df-secondary/25 inline-flex items-center gap-1.5 text-xs font-semibold text-df-secondary shrink-0">
              <Flame className="w-4 h-4 fill-current" />
              <span>{bestStreak}d streak</span>
            </div>
          )}

          <Button onClick={() => { setEditingTask(null); setTaskModalOpen(true); }} className="shrink-0">
            <Plus className="w-4 h-4" /> New Task
          </Button>
        </div>
      </div>

      {/* Quick Action Studio Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
        {quickActions.map(({ label, desc, icon: Icon, accent, onClick }, idx) => (
          <button
            key={label}
            onClick={onClick}
            disabled={label === 'Thinking...'}
            className={`text-left p-3 sm:p-3.5 rounded-xl bg-df-card border border-df-border df-paper-shadow df-interactive-card flex items-center gap-2.5 sm:gap-3 disabled:opacity-60 ${
              idx === quickActions.length - 1 ? 'col-span-2 sm:col-span-1' : ''
            }`}
          >
            <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center shrink-0 ${accent}`}>
              <Icon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[12px] sm:text-[13px] font-semibold text-df-text truncate">{label}</p>
              <p className="text-[10px] sm:text-[11px] text-df-muted truncate">{desc}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Opt-In Gemini Daily Insight */}
      {aiInsight && (
        <Card className="border-df-accent/35 bg-df-accentSoft/60">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-df-accent">
                <Sparkles className="w-3.5 h-3.5" /> Gemini Insight · {aiInsight.model}
              </div>
              <h3 className="font-serif text-lg font-semibold text-df-text">{aiInsight.headline}</h3>
              <p className="text-sm text-df-muted leading-relaxed">{aiInsight.insight}</p>
              <p className="text-xs text-df-text pt-1">
                <span className="font-semibold text-df-accent">Try this today:</span> {aiInsight.focusRecommendation}
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => navigate('/ai-coach')}>
              Open Coach
            </Button>
          </div>
        </Card>
      )}

      {/* Main Command Desk */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Today's Priorities + Inline Add */}
        <Card className="lg:col-span-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-df-border">
            <div className="flex items-center gap-4">
              <ProgressRing percent={dp.completionPercentage} size={82} stroke={7} label="Today" />
              <div>
                <h2 className="font-serif text-xl font-semibold text-df-text">Today&apos;s Focus</h2>
                <p className="text-xs text-df-muted mt-0.5">
                  {dp.completed} of {dp.totalScheduled} done · {dp.pending} remaining
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <Badge className="bg-df-accentSoft text-df-accent border-df-accent/20">
                    Consistency {data?.consistency?.score ?? 0}/100
                  </Badge>
                </div>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={() => navigate('/my-day')}>
              Open My Day <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>

          {/* Instant Inline Quick-Add */}
          <form onSubmit={handleQuickInlineAdd} className="relative flex items-center">
            <Plus className="w-4 h-4 text-df-muted absolute left-3.5 pointer-events-none" />
            <input
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              disabled={quickAdding}
              placeholder="Capture a task for today and press Enter..."
              className="w-full h-11 pl-10 pr-24 rounded-xl bg-df-bg border border-df-border text-sm text-df-text placeholder:text-df-muted focus:outline-none focus:ring-2 focus:ring-df-accent/25 focus:border-df-accent/40 transition-all"
            />
            <button
              type="submit"
              disabled={!quickTitle.trim() || quickAdding}
              className="absolute right-2 px-2.5 py-1.5 rounded-lg bg-df-accent text-white text-xs font-medium inline-flex items-center gap-1 disabled:opacity-40 transition-opacity"
            >
              Add <CornerDownLeft className="w-3 h-3" />
            </button>
          </form>

          {data?.topPriorities?.length ? (
            <div className="space-y-2">
              {data.topPriorities.map((task) => {
                const pMeta = PRIORITY_META[task.priority] || PRIORITY_META.medium;
                const isDone = task.status === 'completed';
                return (
                  <div
                    key={task._id}
                    className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-all ${
                      isDone
                        ? 'bg-df-surface/40 border-df-border/70 opacity-75'
                        : 'bg-df-bg/60 border-df-border hover:border-df-accent/40'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        onClick={() => toggleTask(task)}
                        className={`shrink-0 transition-colors ${isDone ? 'text-df-success' : 'text-df-muted hover:text-df-accent'} ${poppedIds[task._id] ? 'df-check-pop' : ''}`}
                      >
                        {isDone ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                      </button>
                      <div className="min-w-0">
                        <p className={`text-sm font-medium truncate ${isDone ? 'line-through text-df-muted' : 'text-df-text'}`}>
                          {task.title}
                        </p>
                        <p className="text-[11px] text-df-muted">
                          {task.category} · {formatMinutes(task.estimatedDuration)}
                          {task.scheduledTime ? ` · ${task.scheduledTime}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide border ${pMeta.color}`}>
                        {pMeta.label}
                      </span>
                      <button
                        onClick={() => { setEditingTask(task); setTaskModalOpen(true); }}
                        className="text-xs text-df-muted hover:text-df-text px-2 py-1 rounded-md hover:bg-df-surface"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="Clean slate for today"
              description="Type a task above and hit Enter to build momentum right away."
            />
          )}
        </Card>

        {/* Right Column: Habits Check-in */}
        <Card className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-df-border">
            <div>
              <h2 className="font-serif text-xl font-semibold text-df-text">Daily Habits</h2>
              <p className="text-[11px] text-df-muted">Tap to check off</p>
            </div>
            <button onClick={() => navigate('/habits')} className="text-xs font-medium text-df-accent hover:underline">
              Manage
            </button>
          </div>

          {data?.habitsToday?.length ? (
            <div className="space-y-2">
              {data.habitsToday.map((habit) => (
                <button
                  key={habit._id}
                  onClick={() => toggleHabit(habit)}
                  className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-all ${
                    habit.completedToday
                      ? 'bg-df-accentSoft/70 border-df-accent/30'
                      : 'bg-df-bg/60 border-df-border hover:border-df-accent/40'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={poppedIds[habit._id] ? 'df-check-pop' : ''}>
                      {habit.completedToday ? (
                        <CheckCircle2 className="w-[18px] h-[18px] text-df-accent shrink-0" />
                      ) : (
                        <Circle className="w-[18px] h-[18px] text-df-muted shrink-0" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className={`text-sm font-medium truncate ${habit.completedToday ? 'text-df-accent' : 'text-df-text'}`}>
                        {habit.name}
                      </p>
                      <p className="text-[11px] text-df-muted">Best {habit.longestStreak}d</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-df-secondary shrink-0">
                    <Flame className="w-3.5 h-3.5" /> {habit.currentStreak}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No habits yet"
              description="Add simple daily anchors like DSA practice, reading, or a walk."
              action={<Button size="sm" variant="secondary" onClick={() => navigate('/habits')}>Create Habit</Button>}
            />
          )}
        </Card>
      </div>

      {/* Weekly KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card padding="p-4" interactive>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-df-muted">Tasks Done</p>
          <p className="font-serif text-3xl font-semibold text-df-text mt-1 tabular-nums">{ws.tasksCompleted}</p>
          <div className="mt-1"><Delta value={ws.deltas?.tasksCompleted} /></div>
        </Card>
        <Card padding="p-4" interactive>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-df-muted">Completion Rate</p>
          <p className="font-serif text-3xl font-semibold text-df-text mt-1 tabular-nums">{ws.completionRate}%</p>
          <div className="mt-1"><Delta value={ws.deltas?.completionRate} suffix="%" /></div>
        </Card>
        <Card padding="p-4" interactive>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-df-muted">Habit Rhythm</p>
          <p className="font-serif text-3xl font-semibold text-df-text mt-1 tabular-nums">{ws.habitConsistency}%</p>
          <div className="mt-1"><Delta value={ws.deltas?.habitConsistency} suffix="%" /></div>
        </Card>
        <Card padding="p-4" interactive>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-df-muted">Deep Focus</p>
          <p className="font-serif text-3xl font-semibold text-df-text mt-1 tabular-nums">{ws.focusedHours}h</p>
          <div className="mt-1"><Delta value={Math.round((ws.deltas?.focusMinutes || 0) / 60)} suffix="h" /></div>
        </Card>
      </div>

      {/* Knowledge & Memory Glimpse Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Study Notes */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif text-xl font-semibold text-df-text">Recent Study Notes</h2>
              <p className="text-xs text-df-muted">Jump back into what you were learning</p>
            </div>
            <button onClick={() => navigate('/notes')} className="text-xs font-medium text-df-accent hover:underline">
              Open Library
            </button>
          </div>
          {recentNotes.length > 0 ? (
            <div className="space-y-2">
              {recentNotes.map((n) => (
                <button
                  key={n._id}
                  onClick={() => navigate('/notes')}
                  className="w-full text-left p-3 rounded-xl bg-df-bg/70 border border-df-border hover:border-df-accent/40 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-df-accent">
                      {n.category}
                    </span>
                    <p className="text-sm font-medium text-df-text truncate">{n.title}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-df-muted shrink-0" />
                </button>
              ))}
            </div>
          ) : (
            <div className="p-6 text-center rounded-xl bg-df-bg/50 border border-dashed border-df-border space-y-2">
              <p className="text-xs text-df-muted">No study notes saved yet.</p>
              <Button size="sm" variant="secondary" onClick={() => navigate('/notes')}>
                <NotebookPen className="w-3.5 h-3.5" /> Create Study Note
              </Button>
            </div>
          )}
        </Card>

        {/* Latest Diary Memory */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif text-xl font-semibold text-df-text">From Your Diary</h2>
              <p className="text-xs text-df-muted">A moment worth remembering</p>
            </div>
            <button onClick={() => navigate('/diary')} className="text-xs font-medium text-df-secondary hover:underline">
              Open Archive
            </button>
          </div>
          {latestMemory ? (
            <button
              onClick={() => navigate('/diary')}
              className="w-full text-left p-5 rounded-xl bg-df-bg/70 border border-df-border hover:border-df-secondary/40 transition-colors space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-df-muted">{latestMemory.dateKey}</span>
                {latestMemory.isMilestone && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-df-secondary">
                    <Star className="w-3 h-3 fill-current" /> Milestone
                  </span>
                )}
              </div>
              <p className="font-serif text-xl font-medium text-df-text">
                {latestMemory.title || latestMemory.biggestAchievement || 'Journal Entry'}
              </p>
              <p className="text-sm text-df-muted line-clamp-3 font-serif italic leading-relaxed">
                {latestMemory.freeFormNotes || latestMemory.biggestAchievement || 'Open your diary to continue writing this memory.'}
              </p>
            </button>
          ) : (
            <div className="p-6 text-center rounded-xl bg-df-bg/50 border border-dashed border-df-border space-y-2">
              <p className="text-xs text-df-muted">Capture your first notable moment or achievement.</p>
              <Button size="sm" variant="secondary" onClick={() => navigate('/diary')}>
                <Feather className="w-3.5 h-3.5" /> Write Diary Entry
              </Button>
            </div>
          )}
        </Card>
      </div>

      {/* Bottom: Balance Radar & Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="font-serif text-xl font-semibold text-df-text">Life Balance</h2>
              <p className="text-xs text-df-muted">Distribution across your focus areas</p>
            </div>
            <button onClick={() => navigate('/analytics')} className="text-xs font-medium text-df-accent hover:underline">
              Analytics
            </button>
          </div>
          <LifeBalanceRadar categories={data?.lifeBalance || []} />
        </Card>

        <Card className="space-y-4">
          <h2 className="font-serif text-xl font-semibold text-df-text">Upcoming Deadlines</h2>
          <div className="space-y-2.5">
            {data?.upcomingDeadlines?.tasks?.map((t) => (
              <div key={t._id} className="flex items-center justify-between text-sm py-2 border-b border-df-border/60">
                <span className="text-df-text truncate">{t.title}</span>
                <Badge>Due {t.deadline}</Badge>
              </div>
            ))}
            {data?.upcomingDeadlines?.projects?.map((p) => (
              <div key={p._id} className="flex items-center justify-between text-sm py-2 border-b border-df-border/60">
                <span className="text-df-text truncate">Project: {p.name}</span>
                <Badge>{p.deadline}</Badge>
              </div>
            ))}
            {data?.upcomingDeadlines?.milestones?.map((m, idx) => (
              <div key={idx} className="flex items-center justify-between text-sm py-2 border-b border-df-border/60">
                <span className="text-df-text truncate">{m.milestoneTitle} ({m.goalTitle})</span>
                <Badge>{m.targetDate}</Badge>
              </div>
            ))}
            {!data?.upcomingDeadlines?.tasks?.length &&
              !data?.upcomingDeadlines?.projects?.length &&
              !data?.upcomingDeadlines?.milestones?.length && (
                <p className="text-xs text-df-muted py-10 text-center">No urgent deadlines in the next two weeks.</p>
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
    </motion.div>
  );
};
