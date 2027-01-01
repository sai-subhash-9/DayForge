import { useCallback, useEffect, useState } from 'react';
import { Plus, Sparkles, CheckCircle2, Circle, Trash2, CalendarClock } from 'lucide-react';
import { taskAPI, projectAPI, goalAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Card, Badge, EmptyState } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { TaskModal } from '../../components/modals/TaskModal';
import { NaturalLanguageTaskModal } from '../../components/modals/NaturalLanguageTaskModal';
import {
  DEFAULT_TASK_CATEGORIES,
  formatMinutes,
  getTodayKey,
  addDaysKey,
  PRIORITY_META,
  STATUS_META,
} from '../../utils/formatters';

export const TasksPage = () => {
  const toast = useToast();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [goals, setGoals] = useState([]);
  const [filters, setFilters] = useState({ search: '', status: 'all', priority: 'all', category: 'all', sort: 'default' });
  const [selectedIds, setSelectedIds] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [nlModalOpen, setNlModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const load = useCallback(async () => {
    try {
      const [tRes, pRes, gRes] = await Promise.all([
        taskAPI.list({
          search: filters.search || undefined,
          status: filters.status,
          priority: filters.priority,
          category: filters.category,
          sort: filters.sort,
        }),
        projectAPI.list(),
        goalAPI.list(),
      ]);
      setTasks(tRes.data.data.tasks);
      setProjects(pRes.data.data.projects);
      setGoals(gRes.data.data.goals);
    } catch (err) {
      toast.error(err.message);
    }
  }, [filters, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (payload) => {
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

  const handleBulk = async (action, extra = {}) => {
    if (!selectedIds.length) return;
    try {
      await taskAPI.bulk({ taskIds: selectedIds, action, ...extra });
      toast.success(`Bulk action "${action}" applied to ${selectedIds.length} task(s)`);
      setSelectedIds([]);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-df-text">Task Management</h1>
          <p className="text-sm text-df-muted">Manage one-time, recurring, and project-linked tasks across your workspace.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => setNlModalOpen(true)}>
            <Sparkles className="w-4 h-4 text-df-accent" /> Natural-Language Add
          </Button>
          <Button onClick={() => { setEditingTask(null); setModalOpen(true); }}>
            <Plus className="w-4 h-4" /> New Task
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card padding="p-4" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <input
          placeholder="Search tasks or tags..."
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          className="h-9 px-3 rounded-lg bg-df-surface border border-df-border text-sm text-df-text"
        />
        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          className="h-9 px-3 rounded-lg bg-df-surface border border-df-border text-sm text-df-text"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="skipped">Skipped</option>
          <option value="rescheduled">Rescheduled</option>
        </select>
        <select
          value={filters.priority}
          onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
          className="h-9 px-3 rounded-lg bg-df-surface border border-df-border text-sm text-df-text"
        >
          <option value="all">All Priorities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          className="h-9 px-3 rounded-lg bg-df-surface border border-df-border text-sm text-df-text"
        >
          <option value="all">All Categories</option>
          {DEFAULT_TASK_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={filters.sort}
          onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
          className="h-9 px-3 rounded-lg bg-df-surface border border-df-border text-sm text-df-text"
        >
          <option value="default">Sort: Recent</option>
          <option value="deadline">Sort: Deadline</option>
          <option value="duration">Sort: Duration</option>
        </select>
      </Card>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-df-accent/10 border border-df-accent/25">
          <span className="text-xs font-medium text-df-text">{selectedIds.length} task(s) selected</span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => handleBulk('complete')}>Mark Complete</Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => handleBulk('reschedule', { scheduledDate: addDaysKey(getTodayKey(), 1) })}
            >
              <CalendarClock className="w-3.5 h-3.5" /> Move to Tomorrow
            </Button>
            <Button size="sm" variant="danger" onClick={() => handleBulk('delete')}>Delete</Button>
          </div>
        </div>
      )}

      {/* Task List */}
      <div className="space-y-2">
        {tasks.length === 0 ? (
          <EmptyState
            title="No tasks match your filters"
            description="Create a new task or broaden your search criteria."
            action={<Button size="sm" onClick={() => setModalOpen(true)}>Create Task</Button>}
          />
        ) : (
          tasks.map((task) => {
            const pMeta = PRIORITY_META[task.priority] || PRIORITY_META.medium;
            const sMeta = STATUS_META[task.status] || STATUS_META.pending;
            const checked = selectedIds.includes(task._id);
            return (
              <Card key={task._id} padding="p-3.5" className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setSelectedIds((prev) =>
                        e.target.checked ? [...prev, task._id] : prev.filter((id) => id !== task._id)
                      )
                    }
                  />
                  <button
                    onClick={async () => {
                      await taskAPI.updateStatus(task._id, {
                        status: task.status === 'completed' ? 'pending' : 'completed',
                      });
                      load();
                    }}
                    className="text-df-muted hover:text-df-accent"
                  >
                    {task.status === 'completed' ? (
                      <CheckCircle2 className="w-4 h-4 text-df-success" />
                    ) : (
                      <Circle className="w-4 h-4" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-sm font-medium ${task.status === 'completed' ? 'line-through text-df-muted' : 'text-df-text'}`}>
                        {task.title}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[11px] border ${pMeta.color}`}>{pMeta.label}</span>
                      <span className={`px-2 py-0.5 rounded text-[11px] border ${sMeta.color}`}>{sMeta.label}</span>
                      {task.isRecurring && <Badge>Recurring ({task.recurrence?.frequency})</Badge>}
                    </div>
                    <p className="text-xs text-df-muted mt-0.5">
                      {task.category} · {task.scheduledDate || 'Unscheduled'} · {formatMinutes(task.estimatedDuration)}
                      {task.subtasks?.length ? ` · ${task.subtasks.filter((s) => s.completed).length}/${task.subtasks.length} subtasks` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button variant="ghost" size="sm" onClick={() => { setEditingTask(task); setModalOpen(true); }}>Edit</Button>
                  <button
                    onClick={async () => {
                      await taskAPI.remove(task._id);
                      toast.success('Task deleted');
                      load();
                    }}
                    className="p-1.5 text-df-muted hover:text-df-danger"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            );
          })
        )}
      </div>

      <TaskModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditingTask(null); }}
        onSave={handleSave}
        initialTask={editingTask}
        projects={projects}
        goals={goals}
      />
      <NaturalLanguageTaskModal open={nlModalOpen} onClose={() => setNlModalOpen(false)} onCreated={load} />
    </div>
  );
};
