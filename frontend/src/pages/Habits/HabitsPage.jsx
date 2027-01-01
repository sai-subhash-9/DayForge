import { useCallback, useEffect, useState } from 'react';
import { Plus, Flame, CheckCircle2, Circle, Pause, Play, Archive, BarChart2, Trash2 } from 'lucide-react';
import { habitAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { Card, Badge, EmptyState } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input, Select } from '../../components/ui/Input';
import { addDaysKey, getTodayKey } from '../../utils/formatters';

export const HabitsPage = () => {
  const { user, refreshUser } = useAuth();
  const toast = useToast();

  const [habits, setHabits] = useState([]);
  const [statusFilter, setStatusFilter] = useState('active');
  const [createOpen, setCreateOpen] = useState(false);
  const [historyModal, setHistoryModal] = useState(null);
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
      toast.success('Habit created');
      setForm({ name: '', description: '', category: 'Personal Development', frequency: 'daily', target: 1, targetUnit: 'times' });
      setCreateOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleDate = async (habit, dateKey, currentlyDone) => {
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-df-text">Habit Tracker</h1>
          <p className="text-sm text-df-muted">Build sustainable daily rituals. Historical records are always preserved.</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-lg bg-df-surface border border-df-border text-sm text-df-text"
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
          title="No habits found"
          description="Start with 2–3 keystone habits such as Workout, LeetCode practice, or Reading."
          action={<Button size="sm" onClick={() => setCreateOpen(true)}>Create Habit</Button>}
        />
      ) : (
        <div className="space-y-3">
          {habits.map((h) => (
            <Card key={h._id} padding="p-4" className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-semibold text-df-text">{h.name}</h3>
                  <Badge>{h.category}</Badge>
                  <Badge>{h.frequency}</Badge>
                  {h.status !== 'active' && <Badge>{h.status}</Badge>}
                </div>
                <p className="text-xs text-df-muted">
                  Target: {h.target} {h.targetUnit} · Total completions: {h.totalCompletions} · Best streak: {h.longestStreak}d
                </p>
              </div>

              {/* 7-Day Grid */}
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-1.5">
                  {last7Keys.map((dk) => {
                    const done = (h.last7Days || []).includes(dk);
                    const dayNum = dk.slice(8);
                    return (
                      <button
                        key={dk}
                        onClick={() => toggleDate(h, dk, done)}
                        title={dk}
                        className={`w-8 h-9 rounded-lg border flex flex-col items-center justify-center text-[10px] transition-colors ${
                          done
                            ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400'
                            : 'bg-df-surface border-df-border text-df-muted hover:border-df-accent/40'
                        }`}
                      >
                        <span>{dayNum}</span>
                        {done ? <CheckCircle2 className="w-3 h-3 mt-0.5" /> : <Circle className="w-3 h-3 mt-0.5 opacity-40" />}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1 text-amber-400 text-xs font-medium min-w-[52px]">
                  <Flame className="w-4 h-4" /> {h.currentStreak}d
                </div>

                <div className="flex items-center gap-1">
                  <button onClick={() => openHistory(h)} className="p-1.5 text-df-muted hover:text-df-text" title="90-day analytics">
                    <BarChart2 className="w-4 h-4" />
                  </button>
                  {h.status === 'active' ? (
                    <button onClick={() => updateHabitStatus(h, 'paused')} className="p-1.5 text-df-muted hover:text-amber-400" title="Pause">
                      <Pause className="w-4 h-4" />
                    </button>
                  ) : (
                    <button onClick={() => updateHabitStatus(h, 'active')} className="p-1.5 text-df-muted hover:text-df-success" title="Resume">
                      <Play className="w-4 h-4" />
                    </button>
                  )}
                  <button onClick={() => updateHabitStatus(h, 'archived')} className="p-1.5 text-df-muted hover:text-df-text" title="Archive">
                    <Archive className="w-4 h-4" />
                  </button>
                  <button
                    onClick={async () => {
                      await habitAPI.remove(h._id);
                      toast.success('Habit removed');
                      load();
                    }}
                    className="p-1.5 text-df-muted hover:text-df-danger"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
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
              <div className="p-3 rounded-lg bg-df-surface border border-df-border">
                <p className="text-xs text-df-muted">Current Streak</p>
                <p className="text-lg font-semibold text-df-text">{historyModal.habit.currentStreak}d</p>
              </div>
              <div className="p-3 rounded-lg bg-df-surface border border-df-border">
                <p className="text-xs text-df-muted">Longest Streak</p>
                <p className="text-lg font-semibold text-df-text">{historyModal.habit.longestStreak}d</p>
              </div>
              <div className="p-3 rounded-lg bg-df-surface border border-df-border">
                <p className="text-xs text-df-muted">Total Logged</p>
                <p className="text-lg font-semibold text-df-text">{historyModal.habit.totalCompletions}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Array.from({ length: 90 }, (_, i) => {
                const dk = addDaysKey(historyModal.startKey, i);
                const done = historyModal.logs.some((l) => l.dateKey === dk && l.completed);
                return (
                  <div
                    key={dk}
                    title={`${dk}: ${done ? 'Completed' : 'Not logged'}`}
                    className={`w-3.5 h-3.5 rounded-[3px] border ${
                      done ? 'bg-emerald-500 border-emerald-500' : 'bg-df-surface border-df-border'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
