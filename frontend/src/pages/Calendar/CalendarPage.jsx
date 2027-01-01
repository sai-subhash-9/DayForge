import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { analyticsAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Card, Badge } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { getTodayKey } from '../../utils/formatters';

export const CalendarPage = () => {
  const toast = useToast();
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [view, setView] = useState('month');
  const [calData, setCalData] = useState(null);
  const [selectedDay, setSelectedDay] = useState(getTodayKey());

  const firstDay = new Date(cursor.year, cursor.month, 1);
  const lastDay = new Date(cursor.year, cursor.month + 1, 0);
  const startKey = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}-01`;
  const endKey = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}-${String(lastDay.getDate()).padStart(2, '0')}`;

  const load = useCallback(async () => {
    try {
      const res = await analyticsAPI.calendar(startKey, endKey);
      setCalData(res.data.data);
    } catch (err) {
      toast.error(err.message);
    }
  }, [startKey, endKey, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const shiftMonth = (delta) => {
    const dt = new Date(cursor.year, cursor.month + delta, 1);
    setCursor({ year: dt.getFullYear(), month: dt.getMonth() });
  };

  const daysInMonth = lastDay.getDate();
  const leadingBlanks = firstDay.getDay();
  const cells = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => {
      const d = i + 1;
      return `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }),
  ];

  const dayTasks = (dk) => (calData?.tasks || []).filter((t) => t.scheduledDate === dk);
  const dayHabits = (dk) => (calData?.habitLogs || []).filter((l) => l.dateKey === dk);
  const dayProjects = (dk) => (calData?.projects || []).filter((p) => p.deadline === dk);
  const dayMilestones = (dk) => (calData?.milestones || []).filter((m) => m.dateKey === dk);
  const dayReviews = (dk) => (calData?.dailyReviews || []).filter((r) => r.dateKey === dk);

  const monthTitle = firstDay.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-df-text">Calendar</h1>
          <p className="text-sm text-df-muted">Inspect scheduled tasks, habit streaks, project deadlines, milestones, and reviews.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-df-surface border border-df-border p-0.5">
            {['month', 'week', 'day'].map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`px-3 py-1 rounded-md text-xs font-medium capitalize ${
                  view === v ? 'bg-df-card text-df-text shadow-sm' : 'text-df-muted'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
          <Button variant="secondary" size="sm" onClick={() => shiftMonth(-1)}><ChevronLeft className="w-4 h-4" /></Button>
          <span className="text-sm font-medium min-w-[130px] text-center">{monthTitle}</span>
          <Button variant="secondary" size="sm" onClick={() => shiftMonth(1)}><ChevronRight className="w-4 h-4" /></Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2" padding="p-4">
          {view !== 'day' ? (
            <>
              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-df-muted pb-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d}>{d}</div>)}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {cells.map((dk, idx) => {
                  if (!dk) return <div key={`blank-${idx}`} className="h-20 rounded-lg bg-df-surface/20" />;
                  const tCount = dayTasks(dk).length;
                  const hCount = dayHabits(dk).length;
                  const hasDeadline = dayProjects(dk).length > 0 || dayMilestones(dk).length > 0;
                  const isSelected = dk === selectedDay;
                  return (
                    <button
                      key={dk}
                      onClick={() => setSelectedDay(dk)}
                      className={`h-20 p-2 rounded-lg border text-left flex flex-col justify-between transition-colors ${
                        isSelected
                          ? 'bg-df-accent/12 border-df-accent'
                          : 'bg-df-surface/40 border-df-border hover:border-df-accent/40'
                      }`}
                    >
                      <span className={`text-xs font-medium ${dk === getTodayKey() ? 'text-df-accent' : 'text-df-text'}`}>
                        {Number(dk.slice(8))}
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {tCount > 0 && <span className="text-[10px] px-1 rounded bg-df-accent/20 text-df-accent">{tCount}T</span>}
                        {hCount > 0 && <span className="text-[10px] px-1 rounded bg-emerald-500/20 text-emerald-400">{hCount}H</span>}
                        {hasDeadline && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 self-center" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-df-text">Daily Schedule — {selectedDay}</h3>
              {dayTasks(selectedDay).length === 0 ? (
                <p className="text-xs text-df-muted py-6">No scheduled tasks on {selectedDay}.</p>
              ) : (
                dayTasks(selectedDay).map((t) => (
                  <div key={t._id} className="p-3 rounded-lg bg-df-surface border border-df-border flex justify-between text-sm">
                    <span>{t.scheduledTime ? `${t.scheduledTime} · ` : ''}{t.title}</span>
                    <Badge>{t.status}</Badge>
                  </div>
                ))
              )}
            </div>
          )}
        </Card>

        {/* Day Inspector */}
        <Card className="space-y-4">
          <h2 className="text-base font-semibold text-df-text">Activity on {selectedDay}</h2>

          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wider text-df-muted">Tasks ({dayTasks(selectedDay).length})</p>
            {dayTasks(selectedDay).map((t) => (
              <div key={t._id} className="text-xs p-2.5 rounded-lg bg-df-surface border border-df-border flex justify-between">
                <span className={t.status === 'completed' ? 'line-through text-df-muted' : 'text-df-text'}>{t.title}</span>
                <span className="text-df-muted capitalize">{t.status}</span>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wider text-df-muted">Habits Completed ({dayHabits(selectedDay).length})</p>
            <div className="flex flex-wrap gap-1.5">
              {dayHabits(selectedDay).map((l) => (
                <Badge key={l._id}>{l.habit?.name || 'Habit'}</Badge>
              ))}
            </div>
          </div>

          {dayProjects(selectedDay).length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-wider text-amber-400">Project Deadlines</p>
              {dayProjects(selectedDay).map((p) => (
                <p key={p._id} className="text-xs text-df-text">{p.name}</p>
              ))}
            </div>
          )}

          {dayMilestones(selectedDay).length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-wider text-df-accent">Goal Milestones</p>
              {dayMilestones(selectedDay).map((m, i) => (
                <p key={i} className="text-xs text-df-text">{m.title} ({m.goalTitle})</p>
              ))}
            </div>
          )}

          {dayReviews(selectedDay).length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wider text-df-success">Daily Review Logged</p>
              <p className="text-xs text-df-muted">{dayReviews(selectedDay)[0].biggestAchievement || 'Completed'}</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
