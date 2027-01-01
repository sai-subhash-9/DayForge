import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, CheckCircle2 } from 'lucide-react';
import { focusAPI, taskAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { Card, Badge } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Input';
import { formatMinutes } from '../../utils/formatters';

const PRESETS = {
  work: { label: 'Focus Session', defaultMins: 25 },
  short_break: { label: 'Short Break', defaultMins: 5 },
  long_break: { label: 'Long Break', defaultMins: 15 },
};

export const FocusPage = () => {
  const { user, refreshUser } = useAuth();
  const toast = useToast();

  const [sessionType, setSessionType] = useState('work');
  const [customMins, setCustomMins] = useState(user?.pomodoroSettings?.workMinutes || 25);
  const [secondsLeft, setSecondsLeft] = useState((user?.pomodoroSettings?.workMinutes || 25) * 60);
  const [running, setRunning] = useState(false);
  const [startedAt, setStartedAt] = useState(null);
  const [selectedTask, setSelectedTask] = useState('');
  const [tasks, setTasks] = useState([]);
  const [history, setHistory] = useState({ sessions: [], summary: { totalMinutes: 0, totalHours: 0, totalSessions: 0 } });
  const intervalRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const [hRes, tRes] = await Promise.all([focusAPI.history(20), taskAPI.list({ status: 'pending' })]);
      setHistory(hRes.data.data);
      setTasks(tRes.data.data.tasks);
    } catch (err) {
      toast.error(err.message);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const recordSession = useCallback(
    async (elapsedMinutes) => {
      try {
        await focusAPI.complete({
          task: selectedTask || null,
          mode: customMins === 25 ? 'pomodoro' : 'custom',
          sessionType,
          plannedMinutes: Number(customMins),
          actualMinutes: Math.max(1, elapsedMinutes),
          startedAt: startedAt || new Date().toISOString(),
          completedAt: new Date().toISOString(),
        });
        toast.success(`Recorded ${Math.max(1, elapsedMinutes)}m ${PRESETS[sessionType].label}`);
        await Promise.all([load(), refreshUser()]);
      } catch (err) {
        toast.error(err.message);
      }
    },
    [selectedTask, customMins, sessionType, startedAt, toast, load, refreshUser]
  );

  useEffect(() => {
    if (!running) {
      clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          setRunning(false);
          recordSession(Number(customMins));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [running, customMins, recordSession]);

  const switchType = (type) => {
    setRunning(false);
    setSessionType(type);
    const mins = PRESETS[type].defaultMins;
    setCustomMins(mins);
    setSecondsLeft(mins * 60);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-df-text">Focus Mode</h1>
        <p className="text-sm text-df-muted">Distraction-free Pomodoro and custom deep work sessions recorded to your history.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 flex flex-col items-center justify-center py-10 space-y-6">
          <div className="inline-flex rounded-lg bg-df-surface border border-df-border p-1">
            {Object.entries(PRESETS).map(([key, meta]) => (
              <button
                key={key}
                onClick={() => switchType(key)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium ${
                  sessionType === key ? 'bg-df-card text-df-text shadow-sm' : 'text-df-muted'
                }`}
              >
                {meta.label}
              </button>
            ))}
          </div>

          <div className="text-7xl font-mono font-semibold tracking-tight text-df-text tabular-nums">
            {mm}:{ss}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-md">
            <div className="w-28">
              <label className="block text-[11px] text-df-muted mb-1">Minutes</label>
              <input
                type="number"
                min={1}
                max={180}
                disabled={running}
                value={customMins}
                onChange={(e) => {
                  const val = Math.max(1, Number(e.target.value) || 1);
                  setCustomMins(val);
                  setSecondsLeft(val * 60);
                }}
                className="w-full h-9 px-3 rounded-lg bg-df-surface border border-df-border text-sm text-df-text"
              />
            </div>
            <div className="flex-1 min-w-[200px]">
              <Select label="Associate with Task" value={selectedTask} onChange={(e) => setSelectedTask(e.target.value)}>
                <option value="">General Deep Work</option>
                {tasks.map((t) => <option key={t._id} value={t._id}>{t.title}</option>)}
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              size="lg"
              onClick={() => {
                if (!running && !startedAt) setStartedAt(new Date().toISOString());
                setRunning((r) => !r);
              }}
            >
              {running ? <><Pause className="w-4 h-4" /> Pause</> : <><Play className="w-4 h-4" /> Start</>}
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => {
                setRunning(false);
                setStartedAt(null);
                setSecondsLeft(Number(customMins) * 60);
              }}
            >
              <RotateCcw className="w-4 h-4" /> Reset
            </Button>
            <Button
              variant="ghost"
              size="lg"
              onClick={() => {
                const elapsed = Math.max(1, Math.round((Number(customMins) * 60 - secondsLeft) / 60) || Number(customMins));
                setRunning(false);
                recordSession(elapsed);
              }}
            >
              <CheckCircle2 className="w-4 h-4" /> Log Now
            </Button>
          </div>
        </Card>

        <Card className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-df-text">Focus History</h2>
            <p className="text-xs text-df-muted">
              {history.summary.totalHours}h total across {history.summary.totalSessions} work sessions
            </p>
          </div>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {history.sessions.length === 0 ? (
              <p className="text-xs text-df-muted py-6 text-center">Complete a session to track your deep work history.</p>
            ) : (
              history.sessions.map((s) => (
                <div key={s._id} className="p-2.5 rounded-lg bg-df-surface border border-df-border text-xs flex justify-between">
                  <div className="min-w-0">
                    <p className="font-medium text-df-text truncate">{s.task?.title || PRESETS[s.sessionType]?.label}</p>
                    <p className="text-df-muted">{s.dateKey}</p>
                  </div>
                  <Badge>{formatMinutes(s.actualMinutes)}</Badge>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
