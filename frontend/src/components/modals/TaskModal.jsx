import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input, Select, Textarea } from '../ui/Input';
import { Button } from '../ui/Button';
import { DEFAULT_TASK_CATEGORIES, getTodayKey } from '../../utils/formatters';
import { Plus, Trash2 } from 'lucide-react';

export const TaskModal = ({ open, onClose, onSave, initialTask = null, defaultDate = getTodayKey(), projects = [], goals = [] }) => {
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Career',
    priority: 'medium',
    estimatedDuration: 30,
    scheduledDate: defaultDate,
    scheduledTime: '',
    deadline: '',
    notes: '',
    tagsText: '',
    project: '',
    goal: '',
    isTopThree: false,
    isRecurring: false,
    recurrenceFrequency: 'daily',
    recurrenceInterval: 1,
    subtasks: [],
  });
  const [newSubtask, setNewSubtask] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialTask) {
      setForm({
        title: initialTask.title || '',
        description: initialTask.description || '',
        category: initialTask.category || 'Career',
        priority: initialTask.priority || 'medium',
        estimatedDuration: initialTask.estimatedDuration ?? 30,
        scheduledDate: initialTask.scheduledDate || defaultDate,
        scheduledTime: initialTask.scheduledTime || '',
        deadline: initialTask.deadline || '',
        notes: initialTask.notes || '',
        tagsText: (initialTask.tags || []).join(', '),
        project: initialTask.project?._id || initialTask.project || '',
        goal: initialTask.goal?._id || initialTask.goal || '',
        isTopThree: Boolean(initialTask.isTopThree),
        isRecurring: Boolean(initialTask.isRecurring),
        recurrenceFrequency: initialTask.recurrence?.frequency || 'daily',
        recurrenceInterval: initialTask.recurrence?.interval || 1,
        subtasks: initialTask.subtasks || [],
      });
    } else {
      setForm((prev) => ({
        ...prev,
        title: '',
        description: '',
        scheduledDate: defaultDate,
        scheduledTime: '',
        deadline: '',
        notes: '',
        tagsText: '',
        isTopThree: false,
        isRecurring: false,
        subtasks: [],
      }));
    }
  }, [initialTask, defaultDate, open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description,
        category: form.category,
        priority: form.priority,
        estimatedDuration: Number(form.estimatedDuration) || 30,
        scheduledDate: form.scheduledDate,
        scheduledTime: form.scheduledTime,
        deadline: form.deadline,
        notes: form.notes,
        tags: form.tagsText.split(',').map((t) => t.trim()).filter(Boolean),
        project: form.project || null,
        goal: form.goal || null,
        isTopThree: form.isTopThree,
        subtasks: form.subtasks,
        isRecurring: form.isRecurring,
        ...(form.isRecurring
          ? {
              recurrence: {
                frequency: form.recurrenceFrequency,
                interval: Number(form.recurrenceInterval) || 1,
              },
            }
          : {}),
      };
      await onSave(payload);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const addSubtask = () => {
    if (!newSubtask.trim()) return;
    setForm((f) => ({ ...f, subtasks: [...f.subtasks, { title: newSubtask.trim(), completed: false }] }));
    setNewSubtask('');
  };

  return (
    <Modal open={open} onClose={onClose} title={initialTask ? 'Edit Task' : 'New Task'} maxWidth="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Task Title"
          required
          placeholder="e.g. Complete semantic retrieval evaluation"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
        <Textarea
          label="Description"
          rows={2}
          placeholder="Context or acceptance criteria..."
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Select label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {DEFAULT_TASK_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
          <Select label="Priority" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </Select>
          <Input
            label="Est. Duration (min)"
            type="number"
            min={5}
            max={600}
            value={form.estimatedDuration}
            onChange={(e) => setForm({ ...form, estimatedDuration: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="Scheduled Date"
            type="date"
            value={form.scheduledDate}
            onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })}
          />
          <Input
            label="Scheduled Time"
            type="time"
            value={form.scheduledTime}
            onChange={(e) => setForm({ ...form, scheduledTime: e.target.value })}
          />
          <Input
            label="Deadline (Optional)"
            type="date"
            value={form.deadline}
            onChange={(e) => setForm({ ...form, deadline: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select label="Linked Project" value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })}>
            <option value="">None</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>{p.name}</option>
            ))}
          </Select>
          <Select label="Linked Goal" value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })}>
            <option value="">None</option>
            {goals.map((g) => (
              <option key={g._id} value={g._id}>{g.title}</option>
            ))}
          </Select>
        </div>

        <Input
          label="Tags (comma-separated)"
          placeholder="deep-work, backend, research"
          value={form.tagsText}
          onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
        />

        {/* Subtasks */}
        <div className="space-y-2">
          <label className="block text-xs font-medium text-df-muted">Subtasks</label>
          <div className="flex gap-2">
            <input
              value={newSubtask}
              onChange={(e) => setNewSubtask(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSubtask();
                }
              }}
              placeholder="Add a subtask..."
              className="flex-1 h-9 px-3 rounded-lg bg-df-surface border border-df-border text-sm text-df-text focus:outline-none focus:border-df-accent"
            />
            <Button variant="secondary" onClick={addSubtask}>
              <Plus className="w-4 h-4" />
            </Button>
          </div>
          {form.subtasks.length > 0 && (
            <ul className="space-y-1.5">
              {form.subtasks.map((s, idx) => (
                <li key={idx} className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-md bg-df-surface">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={s.completed}
                      onChange={() =>
                        setForm((f) => ({
                          ...f,
                          subtasks: f.subtasks.map((st, i) => (i === idx ? { ...st, completed: !st.completed } : st)),
                        }))
                      }
                    />
                    <span className={s.completed ? 'line-through text-df-muted' : 'text-df-text'}>{s.title}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, subtasks: f.subtasks.filter((_, i) => i !== idx) }))}
                    className="text-df-muted hover:text-df-danger"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Options */}
        <div className="flex flex-wrap items-center gap-5 pt-1">
          <label className="flex items-center gap-2 text-xs text-df-text cursor-pointer">
            <input
              type="checkbox"
              checked={form.isTopThree}
              onChange={(e) => setForm({ ...form, isTopThree: e.target.checked })}
            />
            Mark as Top 3 Priority
          </label>
          <label className="flex items-center gap-2 text-xs text-df-text cursor-pointer">
            <input
              type="checkbox"
              checked={form.isRecurring}
              onChange={(e) => setForm({ ...form, isRecurring: e.target.checked })}
            />
            Recurring Task
          </label>
        </div>

        {form.isRecurring && (
          <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-df-surface border border-df-border">
            <Select
              label="Frequency"
              value={form.recurrenceFrequency}
              onChange={(e) => setForm({ ...form, recurrenceFrequency: e.target.value })}
            >
              <option value="daily">Daily</option>
              <option value="weekdays">Weekdays (Mon–Fri)</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </Select>
            <Input
              label="Interval"
              type="number"
              min={1}
              max={30}
              value={form.recurrenceInterval}
              onChange={(e) => setForm({ ...form, recurrenceInterval: e.target.value })}
            />
          </div>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-df-border">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>{initialTask ? 'Save Changes' : 'Create Task'}</Button>
        </div>
      </form>
    </Modal>
  );
};
