import { useCallback, useEffect, useState } from 'react';
import { Plus, Target, Trash2, CheckCircle2, Circle } from 'lucide-react';
import { goalAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { Card, Badge, EmptyState } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { addDaysKey, getTodayKey } from '../../utils/formatters';

export const GoalsPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [goals, setGoals] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    type: 'medium-term',
    category: 'Career and Technical Development',
    startDate: getTodayKey(),
    targetDate: addDaysKey(getTodayKey(), 90),
    progressMode: 'milestone',
    milestonesText: '',
  });

  const load = useCallback(async () => {
    try {
      const res = await goalAPI.list();
      setGoals(res.data.data.goals);
    } catch (err) {
      toast.error(err.message);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const milestones = form.milestonesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((title) => ({ title, completed: false }));
      await goalAPI.create({
        title: form.title,
        description: form.description,
        type: form.type,
        category: form.category,
        startDate: form.startDate,
        targetDate: form.targetDate,
        progressMode: milestones.length ? 'milestone' : form.progressMode,
        milestones,
      });
      toast.success('Goal created');
      setOpen(false);
      setForm({ ...form, title: '', description: '', milestonesText: '' });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleMilestone = async (goal, idx) => {
    const updated = goal.milestones.map((m, i) => (i === idx ? { ...m, completed: !m.completed } : m));
    await goalAPI.update(goal._id, { milestones: updated });
    load();
  };

  const updateManualProgress = async (goal, value) => {
    await goalAPI.update(goal._id, { progressMode: 'manual', progressPercentage: Number(value) });
    load();
  };

  const daysRemaining = (targetDate) => {
    const diff = Math.ceil((new Date(targetDate) - new Date()) / 86400000);
    return diff >= 0 ? `${diff}d left` : `${Math.abs(diff)}d overdue`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-df-text">Goals</h1>
          <p className="text-sm text-df-muted">Connect daily tasks, habits, and projects to short-, medium-, and long-term goals.</p>
        </div>
        <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> New Goal</Button>
      </div>

      {goals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No goals tracked yet"
          description="Define measurable milestones to connect your daily actions to long-term outcomes."
          action={<Button size="sm" onClick={() => setOpen(true)}>Create First Goal</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {goals.map((g) => (
            <Card key={g._id} className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-semibold text-df-text">{g.title}</h3>
                    <Badge>{g.type}</Badge>
                    <Badge>{g.status}</Badge>
                  </div>
                  <p className="text-xs text-df-muted mt-1">{g.category} · Target {g.targetDate} ({daysRemaining(g.targetDate)})</p>
                </div>
                <button
                  onClick={async () => { await goalAPI.remove(g._id); toast.success('Goal deleted'); load(); }}
                  className="text-df-muted hover:text-df-danger"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {g.description && <p className="text-xs text-df-muted">{g.description}</p>}

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-df-muted">Progress</span>
                  <span className="font-medium text-df-text tabular-nums">{g.progressPercentage}%</span>
                </div>
                <div className="h-2 rounded-full bg-df-surface overflow-hidden">
                  <div className="h-full bg-df-accent transition-all" style={{ width: `${g.progressPercentage}%` }} />
                </div>
                {g.progressMode === 'manual' && (
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={g.progressPercentage}
                    onChange={(e) => updateManualProgress(g, e.target.value)}
                    className="w-full accent-df-accent"
                  />
                )}
              </div>

              {g.milestones?.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-df-muted">Milestones</p>
                  {g.milestones.map((m, idx) => (
                    <button
                      key={m._id || idx}
                      onClick={() => toggleMilestone(g, idx)}
                      className="w-full flex items-center gap-2 text-xs text-left py-1 hover:text-df-accent"
                    >
                      {m.completed ? <CheckCircle2 className="w-4 h-4 text-df-success shrink-0" /> : <Circle className="w-4 h-4 text-df-muted shrink-0" />}
                      <span className={m.completed ? 'line-through text-df-muted' : 'text-df-text'}>{m.title}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-2 border-t border-df-border text-[11px] text-df-muted">
                <span>{g.linkedTasks?.length || 0} linked tasks</span>
                <span>·</span>
                <span>{g.linkedHabits?.length || 0} linked habits</span>
                <span>·</span>
                <span>{g.linkedProjects?.length || 0} linked projects</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Create Goal">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Goal Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <Textarea label="Description" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Horizon" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="short-term">Short-term</option>
              <option value="medium-term">Medium-term</option>
              <option value="long-term">Long-term</option>
            </Select>
            <Select label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {(user?.categories || ['Career and Technical Development']).map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Start Date" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            <Input label="Target Date" type="date" value={form.targetDate} onChange={(e) => setForm({ ...form, targetDate: e.target.value })} />
          </div>
          <Textarea
            label="Milestones (one per line, optional)"
            rows={3}
            placeholder="Finish system architecture&#10;Complete backend API&#10;Ship production release"
            value={form.milestonesText}
            onChange={(e) => setForm({ ...form, milestonesText: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Create Goal</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
