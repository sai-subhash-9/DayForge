import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analyticsAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Card, Badge, Skeleton } from '../../components/ui/Card';
import { ActivityHeatmap } from '../../charts/ActivityHeatmap';

export const AnalyticsPage = () => {
  const toast = useToast();
  const [period, setPeriod] = useState('weekly');
  const [weekly, setWeekly] = useState(null);
  const [monthly, setMonthly] = useState(null);
  const [heatmap, setHeatmap] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([analyticsAPI.weekly(), analyticsAPI.monthly(), analyticsAPI.heatmap(180)])
      .then(([w, m, h]) => {
        setWeekly(w.data.data);
        setMonthly(m.data.data);
        setHeatmap(h.data.data.heatmap);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading) return <Skeleton className="h-96 w-full" />;

  const activeReport = period === 'weekly' ? weekly : monthly;
  const cur = activeReport?.current;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-df-text">Analytics & Reports</h1>
          <p className="text-sm text-df-muted">100% deterministic metrics calculated directly from your MongoDB history.</p>
        </div>
        <div className="inline-flex rounded-lg bg-df-surface border border-df-border p-0.5">
          <button
            onClick={() => setPeriod('weekly')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium ${period === 'weekly' ? 'bg-df-card text-df-text shadow-sm' : 'text-df-muted'}`}
          >
            Weekly Report
          </button>
          <button
            onClick={() => setPeriod('monthly')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium ${period === 'monthly' ? 'bg-df-card text-df-text shadow-sm' : 'text-df-muted'}`}
          >
            Monthly Report
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card padding="p-4">
          <p className="text-xs text-df-muted">Completion Rate</p>
          <p className="text-2xl font-semibold text-df-text mt-1">{cur?.completionRate ?? 0}%</p>
          <p className="text-[11px] text-df-muted">{cur?.tasksCompleted}/{cur?.tasksPlanned} tasks</p>
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-df-muted">Habit Consistency</p>
          <p className="text-2xl font-semibold text-df-text mt-1">{cur?.habitConsistency ?? 0}%</p>
          <p className="text-[11px] text-df-muted">{cur?.habitCompletions} logs</p>
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-df-muted">Focused Time</p>
          <p className="text-2xl font-semibold text-df-text mt-1">{cur?.totalFocusHours ?? 0}h</p>
          <p className="text-[11px] text-df-muted">{cur?.totalFocusMinutes} mins</p>
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-df-muted">XP Earned</p>
          <p className="text-2xl font-semibold text-df-accent mt-1">{cur?.xpEarned ?? 0}</p>
          <p className="text-[11px] text-df-muted">{cur?.rescheduled || cur?.tasksRescheduled || 0} rescheduled</p>
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-df-muted">Consistency Score</p>
          <p className="text-2xl font-semibold text-df-success mt-1">{cur?.consistency?.score ?? 0}/100</p>
          <p className="text-[11px] text-df-muted">{cur?.activeDaysCount}/{cur?.daysCount} active days</p>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-3">
          <h2 className="text-base font-semibold text-df-text">Daily Task Completion</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cur?.dailySeries || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--df-border)" />
                <XAxis dataKey="dateKey" tick={{ fill: 'var(--df-muted)', fontSize: 10 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fill: 'var(--df-muted)', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--df-elevated)', border: '1px solid var(--df-border)', borderRadius: 8 }} />
                <Bar dataKey="tasksPlanned" name="Planned" fill="var(--df-border)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="tasksCompleted" name="Completed" fill="var(--df-accent)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="space-y-3">
          <h2 className="text-base font-semibold text-df-text">Focus Minutes & Habit Momentum</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={cur?.dailySeries || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--df-border)" />
                <XAxis dataKey="dateKey" tick={{ fill: 'var(--df-muted)', fontSize: 10 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fill: 'var(--df-muted)', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--df-elevated)', border: '1px solid var(--df-border)', borderRadius: 8 }} />
                <Line type="monotone" dataKey="focusMinutes" name="Focus (min)" stroke="var(--df-secondary)" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="habitCompletions" name="Habits" stroke="var(--df-success)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Category Analysis (Distinguishing Insufficient Data from Weak Performance) */}
      <Card className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-df-text">Category Health & Areas for Improvement</h2>
          <p className="text-xs text-df-muted">
            Categories with fewer than 2 tracked items are marked as insufficient tracking rather than weak performance.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {(cur?.categories || []).map((c) => (
            <div key={c.category} className="p-3.5 rounded-lg bg-df-surface border border-df-border space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-df-text truncate">{c.category}</span>
                <Badge>{c.label}</Badge>
              </div>
              <p className="text-xs text-df-muted">
                Tasks: {c.completed}/{c.planned} · Habit logs: {c.habitLogs}
              </p>
              <p className="text-xs text-df-muted leading-snug">{c.recommendation}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Consistency Methodology + Activity Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="space-y-3">
          <h2 className="text-base font-semibold text-df-text">Consistency Score Methodology</h2>
          <p className="text-xs text-df-muted leading-relaxed">{cur?.consistency?.methodology?.note}</p>
          <ul className="text-xs space-y-1.5 text-df-text">
            <li className="flex justify-between"><span>Task Completion (35%)</span><span>{cur?.consistency?.components?.taskCompletionRate}%</span></li>
            <li className="flex justify-between"><span>Habit Adherence (35%)</span><span>{cur?.consistency?.components?.habitAdherenceRate}%</span></li>
            <li className="flex justify-between"><span>Active Days (20%)</span><span>{cur?.consistency?.components?.activeDaysRatio}%</span></li>
            <li className="flex justify-between"><span>Review Participation (10%)</span><span>{cur?.consistency?.components?.reviewParticipationRate}%</span></li>
          </ul>
        </Card>

        <Card className="lg:col-span-2 space-y-3">
          <h2 className="text-base font-semibold text-df-text">Activity Heatmap</h2>
          <ActivityHeatmap data={heatmap} />
        </Card>
      </div>
    </div>
  );
};
