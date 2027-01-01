import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, RotateCcw, CheckCircle2, Clock } from 'lucide-react';
import { focusAPI, taskAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { Card, Badge } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Input';
import { formatMinutes } from '../../utils/formatters';

const PRESETS = {
  work: { label: 'Deep Focus', defaultMins: 25, note: 'Single-task with quiet attention' },
  short_break: { label: 'Short Break', defaultMins: 5, note: 'Step away and rest your eyes' },
  long_break: { label: 'Long Break', defaultMins: 15, note: 'Reset before your next block' },
};

const QUICK_MINS = [15, 25, 45, 60];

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
        toast.success(`Logged ${Math.max(1, elapsedMinutes)}m · ${PRESETS[sessionType].label}`);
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
    setStartedAt(null);
    setSessionType(type);
    const mins = PRESETS[type].defaultMins;
    setCustomMins(mins);
    setSecondsLeft(mins * 60);
  };

  const setPresetMinutes = (mins) => {
    if (running) return;
    setCustomMins(mins);
    setSecondsLeft(mins * 60);
  };

  const totalSeconds = Math.max(1, Number(customMins) * 60);
  const progress = Math.max(0, Math.min(1, (totalSeconds - secondsLeft) / totalSeconds));
  const size = 264;
  const stroke = 10;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ - progress * circ;

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const ringColor = sessionType === 'work' ? 'var(--df-accent)' : 'var(--df-secondary)';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="space-y-6"
    >
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-df-accent mb-1">
          Deep Work
        </p>
        <h1 className="font-serif text-3xl font-semibold text-df-text leading-tight">
          Focus Timer
        </h1>
        <p className="text-sm text-df-muted mt-1">{PRESETS[sessionType].note}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-8 flex flex-col items-center justify-center py-10 px-6 space-y-7">
          {/* Mode Switcher */}
          <div className="inline-flex rounded-full bg-df-surface border border-df-border p-1">
            {Object.entries(PRESETS).map(([key, meta]) => (
              <button
                key={key}
                onClick={() => switchType(key)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  sessionType === key
                    ? 'bg-df-card text-df-text df-paper-shadow'
                    : 'text-df-muted hover:text-df-text'
                }`}
              >
                {meta.label}
              </button>
            ))}
          </div>

          {/* Editorial Circular Dial */}
          <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
            <svg width={size} height={size} className="-rotate-90">
              <circle
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke="var(--df-surface)"
                strokeWidth={stroke}
              />
              <circle
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={ringColor}
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={dashOffset}
                style={{ transition: 'stroke-dashoffset 0.6s linear' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-df-muted mb-1">
                {running ? 'In Session' : 'Ready'}
              </span>
              <span className="font-mono text-5xl sm:text-6xl font-medium tracking-tight text-df-text tabular-nums">
                {mm}:{ss}
              </span>
              <span className="text-[11px] text-df-muted mt-2">
                {Math.round(progress * 100)}% complete
              </span>
            </div>
          </div>

          {/* Quick Duration Chips */}
          {sessionType === 'work' && (
            <div className="flex flex-wrap justify-center items-center gap-2">
              {QUICK_MINS.map((m) => (
                <button
                  key={m}
                  disabled={running}
                  onClick={() => setPresetMinutes(m)}
                  className={`px-3 py-1 rounded-full text-xs font-mono border transition-colors disabled:opacity-40 ${
                    Number(customMins) === m
                      ? 'bg-df-accentSoft border-df-accent/40 text-df-accent font-medium'
                      : 'bg-df-bg border-df-border text-df-muted hover:text-df-text'
                  }`}
                >
                  {m}m
                </button>
              ))}
            </div>
          )}

          {/* Task Selector */}
          <div className="w-full max-w-sm">
            <Select label="Focus on task" value={selectedTask} onChange={(e) => setSelectedTask(e.target.value)}>
              <option value="">General Deep Work</option>
              {tasks.map((t) => <option key={t._id} value={t._id}>{t.title}</option>)}
            </Select>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap justify-center items-center gap-2.5 sm:gap-3 w-full">
            <Button
              size="lg"
              className="px-7"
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
              <CheckCircle2 className="w-4 h-4" /> Log
            </Button>
          </div>
        </Card>

        {/* Focus History */}
        <Card className="lg:col-span-4 space-y-4">
          <div className="pb-3 border-b border-df-border">
            <h2 className="font-serif text-xl font-semibold text-df-text">Session Log</h2>
            <p className="text-xs text-df-muted mt-0.5 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-df-accent" />
              {history.summary.totalHours}h logged · {history.summary.totalSessions} sessions
            </p>
          </div>
          <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
            {history.sessions.length === 0 ? (
              <p className="text-xs text-df-muted py-10 text-center">
                Complete your first block to start tracking deep work hours.
              </p>
            ) : (
              history.sessions.map((s) => (
                <div
                  key={s._id}
                  className="p-3 rounded-xl bg-df-bg/70 border border-df-border text-xs flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-df-text truncate">
                      {s.task?.title || PRESETS[s.sessionType]?.label}
                    </p>
                    <p className="text-df-muted font-mono text-[11px]">{s.dateKey}</p>
                  </div>
                  <Badge className="bg-df-accentSoft text-df-accent border-df-accent/20 shrink-0">
                    {formatMinutes(s.actualMinutes)}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </motion.div>
  );
};
