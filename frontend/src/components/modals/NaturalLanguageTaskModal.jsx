import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input, Select } from '../ui/Input';
import { aiAPI, taskAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Sparkles } from 'lucide-react';
import { DEFAULT_TASK_CATEGORIES } from '../../utils/formatters';

export const NaturalLanguageTaskModal = ({ open, onClose, onCreated }) => {
  const [prompt, setPrompt] = useState('');
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setLoading(true);
    try {
      const res = await aiAPI.taskPreview(prompt.trim());
      setPreview(res.data.data.preview);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!preview) return;
    setSaving(true);
    try {
      await taskAPI.create({
        title: preview.title,
        description: preview.description,
        scheduledDate: preview.scheduledDate,
        scheduledTime: preview.scheduledTime,
        estimatedDuration: Number(preview.estimatedDuration) || 30,
        category: preview.category || 'Personal',
        priority: preview.priority || 'medium',
      });
      toast.success('Task saved from AI preview');
      setPrompt('');
      setPreview(null);
      onCreated?.();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Natural-Language Task Capture"
      subtitle="Describe your task naturally — Grok extracts details for your confirmation before saving."
    >
      <form onSubmit={handleAnalyze} className="space-y-4">
        <Input
          label="What do you want to schedule?"
          placeholder='e.g. "Tomorrow at 7 AM, I want to work on ContraDetect for one hour"'
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <Button type="submit" loading={loading} className="w-full">
          <Sparkles className="w-4 h-4" /> Parse with Grok AI
        </Button>
      </form>

      {preview && (
        <div className="mt-5 pt-4 border-t border-df-border space-y-3">
          <p className="text-xs font-medium text-df-accent">Confirmation Preview (Editable)</p>
          <Input label="Title" value={preview.title} onChange={(e) => setPreview({ ...preview, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Date"
              type="date"
              value={preview.scheduledDate || ''}
              onChange={(e) => setPreview({ ...preview, scheduledDate: e.target.value })}
            />
            <Input
              label="Time"
              type="time"
              value={preview.scheduledTime || ''}
              onChange={(e) => setPreview({ ...preview, scheduledTime: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input
              label="Minutes"
              type="number"
              value={preview.estimatedDuration}
              onChange={(e) => setPreview({ ...preview, estimatedDuration: e.target.value })}
            />
            <Select label="Category" value={preview.category} onChange={(e) => setPreview({ ...preview, category: e.target.value })}>
              {DEFAULT_TASK_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
            <Select label="Priority" value={preview.priority} onChange={(e) => setPreview({ ...preview, priority: e.target.value })}>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setPreview(null)}>Discard</Button>
            <Button onClick={handleConfirm} loading={saving}>Confirm & Save Task</Button>
          </div>
        </div>
      )}
    </Modal>
  );
};
