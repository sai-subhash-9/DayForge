import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Flame, CheckCircle2, Circle, Pause, Play, Archive, BarChart2, Trash2 } from 'lucide-react';
import { habitAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { Card, Badge, EmptyState } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input, Select } from '../../components/ui/Input';
import { addDaysKey, getTodayKey } from '../../utils/formatters';

const dayLetter = (dateKey) => {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2);
};

export const HabitsPage = () => {
  const { user, refreshUser } = useAuth();
  const toast = useToast();

  const [habits, setHabits] = useState([]);
  const [statusFilter, setStatusFilter] = useState('active');
  const [createOpen, setCreateOpen] = useState(false);
  const [historyModal, setHistoryModal] = useState(null);
  const [poppedKey, setPoppedKey] = useState('');
  const [form, setForm] = useState({
    name: '',
    description: '',
    category: 'Personal Development',
    frequency: 'daily',
    target: 1,
    targetUnit: 'times',
  });

  const todayKey = getTodayKey();
  const last7Keys = Array.from({ length: 7 }, (_, i) => addDaysKey(todayKey, i - 6));

  const load = useCallback(async () => {
    try {
      const res = await habitAPI.list({ status: statusFilter });
      setHabits(res.data.data.habits);
    } catch (err) {
      toast.error(err.message);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    try {
      await habitAPI.create({ ...form, target: Number(form.target) || 1 });
      toast.success('Habit added');
      setForm({ name: '', description: '', category: 'Personal Development', frequency: 'daily', target: 1, targetUnit: 'times' });
      setCreateOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleDate = async (habit, dateKey, currentlyDone) => {
    if (!currentlyDone) {
      const k = `${habit._id}-${dateKey}`;
      setPoppedKey(k);
      setTimeout(() => setPoppedKey(''), 320);
    }
    try {
      await habitAPI.log(habit._id, { dateKey, completed: !currentlyDone });
      await Promise.all([load(), refreshUser()]);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const updateHabitStatus = async (habit, status) => {
    await habitAPI.update(habit._id, { status });
    toast.success(`Habit marked ${status}`);
    load();
  };

  const openHistory = async (habit) => {
    try {
      const res = await habitAPI.history(habit._id, 90);
      setHistoryModal(res.data.data);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-df-accent mb-1">
            Daily Rhythm
          </p>
          <h1 className="font-serif text-3xl font-semibold text-df-text leading-tight">
            Habit Tracker
          </h1>
          <p className="text-sm text-df-muted mt-1">
            Check off the last 7 days with a tap. Quiet consistency compounds faster than intensity.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-lg bg-df-card border border-df-border text-xs font-medium text-df-text"
          >
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="archived">Archived</option>
            <option value="all">All Habits</option>
          </select>
          <Button onClick={() => setCreateOpen(true)}><Plus className="w-4 h-4" /> New Habit</Button>
        </div>
      </div>

      {habits.length === 0 ? (
        <EmptyState
          title="No habits yet"
          description="Start with 2–3 keystone anchors like Workout, DSA practice, or Reading."
          action={<Button size="sm" onClick={() => setCreateOpen(true)}>Create Habit</Button>}
        />
      ) : (
        <div className="space-y-3">
          {habits.map((h) => (
            <Card
              key={h._id}
              interactive
              padding="p-4 sm:p-5"
              className="flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-[15px] font-semibold text-df-text">{h.name}</h3>
                  <Badge className="bg-df-accentSoft text-df-accent border-df-accent/20 text-[10px]">
                    {h.category}
                  </Badge>
                  {h.status !== 'active' && <Badge className="text-[10px]">{h.status}</Badge>}
                </div>
                <p className="text-xs text-df-muted">
                  {h.target} {h.targetUnit} / {h.frequency} · {h.totalCompletions} logged · Best {h.longestStreak}d
                </p>
              </div>

              {/* Tactile 7-Day Ritual Matrix */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 w-full lg:w-auto">
                <div className="grid grid-cols-7 gap-1.5 w-full sm:w-auto">
                  {last7Keys.map((dk) => {
                    const done = (h.last7Days || []).includes(dk);
                    const isToday = dk === todayKey;
                    const dayNum = dk.slice(8);
                    const k = `${h._id}-${dk}`;
                    return (
                      <button
                        key={dk}
                        onClick={() => toggleDate(h, dk, done)}
                        title={dk}
                        className={`w-full sm:w-9 h-12 rounded-xl border flex flex-col items-center justify-center transition-all ${
                          poppedKey === k ? 'df-check-pop' : ''
                        } ${
                          done
                            ? 'bg-df-accent text-white border-df-accent'
                            : isToday
                            ? 'bg-df-bg border-df-accent/50 text-df-text hover:bg-df-accentSoft/60'
                            : 'bg-df-bg/70 border-df-border text-df-muted hover:border-df-accent/40'
                        }`}
                      >
                        <span className="text-[9px] uppercase tracking-wider opacity-80">{dayLetter(dk)}</span>
                        <span className="text-[11px] font-mono font-medium">{dayNum}</span>
                        {done ? (
                          <CheckCircle2 className="w-3 h-3 mt-0.5" />
                        ) : (
                          <Circle className="w-2.5 h-2.5 mt-0.5 opacity-35" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
                  <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-df-secondary/10 border border-df-secondary/20 text-df-secondary text-xs font-semibold min-w-[56px] justify-center">
                    <Flame className="w-3.5 h-3.5 fill-current" /> {h.currentStreak}d
                  </div>

                  <div className="flex items-center gap-0.5">
                    <button onClick={() => openHistory(h)} className="p-1.5 rounded-md text-df-muted hover:text-df-text hover:bg-df-surface" title="90-day analytics">
                      <BarChart2 className="w-4 h-4" />
                    </button>
                    {h.status === 'active' ? (
                      <button onClick={() => updateHabitStatus(h, 'paused')} className="p-1.5 rounded-md text-df-muted hover:text-df-warning hover:bg-df-surface" title="Pause">
                        <Pause className="w-4 h-4" />
                      </button>
                    ) : (
                      <button onClick={() => updateHabitStatus(h, 'active')} className="p-1.5 rounded-md text-df-muted hover:text-df-accent hover:bg-df-surface" title="Resume">
                        <Play className="w-4 h-4" />
                      </button>
                    )}
                    <button onClick={() => updateHabitStatus(h, 'archived')} className="p-1.5 rounded-md text-df-muted hover:text-df-text hover:bg-df-surface" title="Archive">
                      <Archive className="w-4 h-4" />
                    </button>
                    <button
                      onClick={async () => {
                        await habitAPI.remove(h._id);
                        toast.success('Habit removed');
                        load();
                      }}
                      className="p-1.5 rounded-md text-df-muted hover:text-df-danger hover:bg-df-surface"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Custom Habit">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Habit Name"
            required
            placeholder="e.g. Workout, LeetCode Practice, Reading"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Input
            label="Description"
            placeholder="Short trigger or cue..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {(user?.categories || ['Personal Development', 'Fitness and Health']).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
            <Select label="Frequency" value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })}>
              <option value="daily">Daily</option>
              <option value="weekdays">Weekdays</option>
              <option value="weekly">Weekly</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Target" type="number" min={1} value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} />
            <Input label="Unit" value={form.targetUnit} onChange={(e) => setForm({ ...form, targetUnit: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Create Habit</Button>
          </div>
        </form>
      </Modal>

      {/* 90-Day Habit Analytics Modal */}
      <Modal
        open={Boolean(historyModal)}
        onClose={() => setHistoryModal(null)}
        title={historyModal?.habit?.name || 'Habit Analytics'}
        subtitle={`90-day completion rate: ${historyModal?.completionRate ?? 0}% (${historyModal?.completedInWindow ?? 0} days completed)`}
      >
        {historyModal && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-df-bg border border-df-border">
                <p className="text-[11px] uppercase tracking-wider text-df-muted">Current</p>
                <p className="font-serif text-2xl font-semibold text-df-text mt-0.5">{historyModal.habit.currentStreak}d</p>
              </div>
              <div className="p-3 rounded-xl bg-df-bg border border-df-border">
                <p className="text-[11px] uppercase tracking-wider text-df-muted">Longest</p>
                <p className="font-serif text-2xl font-semibold text-df-text mt-0.5">{historyModal.habit.longestStreak}d</p>
              </div>
              <div className="p-3 rounded-xl bg-df-bg border border-df-border">
                <p className="text-[11px] uppercase tracking-wider text-df-muted">Total</p>
                <p className="font-serif text-2xl font-semibold text-df-text mt-0.5">{historyModal.habit.totalCompletions}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 justify-center p-3 rounded-xl bg-df-bg border border-df-border">
              {Array.from({ length: 90 }, (_, i) => {
                const dk = addDaysKey(historyModal.startKey, i);
                const done = historyModal.logs.some((l) => l.dateKey === dk && l.completed);
                return (
                  <div
                    key={dk}
                    title={`${dk}: ${done ? 'Completed' : 'Not logged'}`}
                    className={`w-3.5 h-3.5 rounded-[4px] border transition-colors ${
                      done ? 'bg-df-accent border-df-accent' : 'bg-df-card border-df-border'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        )}
      </Modal>
    </motion.div>
  );
};
