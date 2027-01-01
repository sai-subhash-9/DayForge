import { useCallback, useEffect, useState } from 'react';
import { Plus, FolderKanban, Trash2, CheckCircle2, Circle } from 'lucide-react';
import { projectAPI, taskAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { Card, Badge, EmptyState } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { PRIORITY_META } from '../../utils/formatters';

export const ProjectsPage = () => {
  const { refreshUser } = useAuth();
  const toast = useToast();
  const [projects, setProjects] = useState([]);
  const [open, setOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState({});
  const [form, setForm] = useState({
    name: '',
    description: '',
    deadline: '',
    priority: 'high',
    milestonesText: '',
  });

  const load = useCallback(async () => {
    try {
      const res = await projectAPI.list();
      setProjects(res.data.data.projects);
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
      await projectAPI.create({
        name: form.name,
        description: form.description,
        deadline: form.deadline,
        priority: form.priority,
        milestones,
      });
      toast.success('Project created');
      setOpen(false);
      setForm({ name: '', description: '', deadline: '', priority: 'high', milestonesText: '' });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const addProjectTask = async (projectId) => {
    const title = (newTaskTitle[projectId] || '').trim();
    if (!title) return;
    await taskAPI.create({ title, project: projectId, category: 'Projects' });
    setNewTaskTitle((prev) => ({ ...prev, [projectId]: '' }));
    load();
  };

  const toggleMilestone = async (project, idx) => {
    const updated = project.milestones.map((m, i) => (i === idx ? { ...m, completed: !m.completed } : m));
    await projectAPI.update(project._id, { milestones: updated });
    await Promise.all([load(), refreshUser()]);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-df-text">Projects</h1>
          <p className="text-sm text-df-muted">Organize multi-step initiatives, milestones, and linked tasks in one place.</p>
        </div>
        <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> New Project</Button>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          description="Create a project like ContraDetect to track milestones and deliverables together."
          action={<Button size="sm" onClick={() => setOpen(true)}>Create Project</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {projects.map((p) => {
            const pMeta = PRIORITY_META[p.priority] || PRIORITY_META.medium;
            return (
              <Card key={p._id} className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-semibold text-df-text">{p.name}</h3>
                      <span className={`px-2 py-0.5 rounded text-[11px] border ${pMeta.color}`}>{pMeta.label}</span>
                      <Badge>{p.status}</Badge>
                    </div>
                    {p.deadline && <p className="text-xs text-df-muted mt-1">Deadline: {p.deadline}</p>}
                  </div>
                  <button
                    onClick={async () => { await projectAPI.remove(p._id); toast.success('Project deleted'); load(); }}
                    className="text-df-muted hover:text-df-danger"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {p.description && <p className="text-xs text-df-muted">{p.description}</p>}

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-df-muted">Overall Progress</span>
                    <span className="font-medium text-df-text">{p.progressPercentage}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-df-surface overflow-hidden">
                    <div className="h-full bg-df-accent transition-all" style={{ width: `${p.progressPercentage}%` }} />
                  </div>
                </div>

                {p.milestones?.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-df-muted">Milestones (+100 XP each)</p>
                    {p.milestones.map((m, idx) => (
                      <button
                        key={m._id || idx}
                        onClick={() => toggleMilestone(p, idx)}
                        className="w-full flex items-center gap-2 text-xs text-left py-1 hover:text-df-accent"
                      >
                        {m.completed ? <CheckCircle2 className="w-4 h-4 text-df-success" /> : <Circle className="w-4 h-4 text-df-muted" />}
                        <span className={m.completed ? 'line-through text-df-muted' : 'text-df-text'}>{m.title}</span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="space-y-2 pt-2 border-t border-df-border">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-df-muted">Project Tasks ({p.tasks?.length || 0})</p>
                  {p.tasks?.map((t) => (
                    <div key={t._id} className="flex items-center justify-between text-xs py-1">
                      <button
                        onClick={async () => {
                          await taskAPI.updateStatus(t._id, { status: t.status === 'completed' ? 'pending' : 'completed' });
                          load();
                        }}
                        className="flex items-center gap-2 text-left"
                      >
                        {t.status === 'completed' ? <CheckCircle2 className="w-3.5 h-3.5 text-df-success" /> : <Circle className="w-3.5 h-3.5 text-df-muted" />}
                        <span className={t.status === 'completed' ? 'line-through text-df-muted' : 'text-df-text'}>{t.title}</span>
                      </button>
                    </div>
                  ))}
                  <div className="flex gap-2 pt-1">
                    <input
                      value={newTaskTitle[p._id] || ''}
                      onChange={(e) => setNewTaskTitle((prev) => ({ ...prev, [p._id]: e.target.value }))}
                      onKeyDown={(e) => { if (e.key === 'Enter') addProjectTask(p._id); }}
                      placeholder="Quick add project task..."
                      className="flex-1 h-8 px-2.5 rounded-md bg-df-surface border border-df-border text-xs text-df-text"
                    />
                    <Button size="sm" variant="secondary" onClick={() => addProjectTask(p._id)}>Add</Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Create Project">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Project Name" required placeholder="e.g. ContraDetect" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Textarea label="Description" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Deadline" type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
            <Select label="Priority" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </Select>
          </div>
          <Textarea
            label="Milestones (one per line)"
            rows={3}
            placeholder="Literature review&#10;Semantic retrieval implementation&#10;Backend & Frontend integration"
            value={form.milestonesText}
            onChange={(e) => setForm({ ...form, milestonesText: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Create Project</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
