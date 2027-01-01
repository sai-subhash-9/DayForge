import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Feather,
  Star,
  Plus,
  Search,
  Trash2,
  Calendar,
  Sparkles,
  Check,
  X,
} from 'lucide-react';
import { journalAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';

const MOODS = [
  { value: 5, label: 'Radiant' },
  { value: 4, label: 'Good' },
  { value: 3, label: 'Steady' },
  { value: 2, label: 'Tired' },
  { value: 1, label: 'Heavy' },
];

const todayKey = () => new Date().toISOString().slice(0, 10);

const formatLongDate = (dateKey) => {
  if (!dateKey) return '';
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

const monthLabel = (dateKey) => {
  if (!dateKey) return '';
  const [y, m] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
};

export const DiaryPage = () => {
  const toast = useToast();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [milestoneOnly, setMilestoneOnly] = useState(false);

  // Editor form
  const [selectedId, setSelectedId] = useState(null);
  const [dateKey, setDateKey] = useState(todayKey());
  const [title, setTitle] = useState('');
  const [mood, setMood] = useState(4);
  const [isMilestone, setIsMilestone] = useState(false);
  const [biggestAchievement, setBiggestAchievement] = useState('');
  const [highlights, setHighlights] = useState([]);
  const [newHighlight, setNewHighlight] = useState('');
  const [freeFormNotes, setFreeFormNotes] = useState('');
  const [lessonsLearned, setLessonsLearned] = useState('');
  const [saving, setSaving] = useState(false);

  const loadEntries = useCallback(async () => {
    setLoading(true);
    try {
      const res = await journalAPI.list({
        search: search.trim() || undefined,
        milestone: milestoneOnly ? 'true' : undefined,
      });
      setEntries(res.data.data.entries || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, milestoneOnly, toast]);

  useEffect(() => {
    const t = setTimeout(loadEntries, 150);
    return () => clearTimeout(t);
  }, [loadEntries]);

  const populateForm = (entry) => {
    setSelectedId(entry._id);
    setDateKey(entry.dateKey || todayKey());
    setTitle(entry.title || '');
    setMood(entry.mood || 3);
    setIsMilestone(Boolean(entry.isMilestone));
    setBiggestAchievement(entry.biggestAchievement || '');
    setHighlights(Array.isArray(entry.highlights) ? entry.highlights : []);
    setFreeFormNotes(entry.freeFormNotes || '');
    setLessonsLearned(entry.lessonsLearned || '');
  };

  const resetForNew = () => {
    setSelectedId(null);
    setDateKey(todayKey());
    setTitle('');
    setMood(4);
    setIsMilestone(false);
    setBiggestAchievement('');
    setHighlights([]);
    setNewHighlight('');
    setFreeFormNotes('');
    setLessonsLearned('');
  };

  const handleAddHighlight = () => {
    const text = newHighlight.trim();
    if (!text) return;
    setHighlights((prev) => [...prev, text]);
    setNewHighlight('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await journalAPI.upsert({
        dateKey,
        title: title.trim(),
        mood: Number(mood),
        isMilestone,
        biggestAchievement: biggestAchievement.trim(),
        highlights,
        freeFormNotes,
        lessonsLearned,
      });
      const saved = res.data.data.entry;
      setEntries((prev) => {
        const exists = prev.some((it) => it._id === saved._id || it.dateKey === saved.dateKey);
        const next = exists
          ? prev.map((it) => (it._id === saved._id || it.dateKey === saved.dateKey ? saved : it))
          : [saved, ...prev];
        return next.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
      });
      setSelectedId(saved._id);
      toast.success('Memory saved to your diary');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await journalAPI.remove(id);
      setEntries((prev) => prev.filter((e) => e._id !== id));
      if (selectedId === id) resetForNew();
      toast.success('Entry deleted');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const grouped = useMemo(() => {
    const map = {};
    for (const entry of entries) {
      const key = monthLabel(entry.dateKey);
      if (!map[key]) map[key] = [];
      map[key].push(entry);
    }
    return Object.entries(map);
  }, [entries]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-df-secondary mb-1">
            Personal Archive
          </p>
          <h1 className="text-3xl font-serif font-semibold text-df-text leading-tight">
            Diary & Moments
          </h1>
          <p className="text-sm text-df-muted mt-1">
            Capture notable days, small victories, and milestones worth reliving years from now.
          </p>
        </div>

        <Button variant="secondary" onClick={resetForNew}>
          <Plus className="w-4 h-4" /> New Entry
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Timeline Column */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-df-muted" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search memories..."
                className="w-full h-9 pl-8 pr-3 rounded-lg bg-df-card border border-df-border text-xs text-df-text placeholder:text-df-muted focus:outline-none focus:ring-2 focus:ring-df-accent/25"
              />
            </div>
            <button
              onClick={() => setMilestoneOnly((m) => !m)}
              className={`h-9 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                milestoneOnly
                  ? 'bg-df-secondary text-white border-df-secondary'
                  : 'bg-df-card text-df-muted border-df-border hover:text-df-text'
              }`}
              title="Show milestone moments only"
            >
              <Star className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-4 max-h-[calc(100vh-250px)] overflow-y-auto pr-1">
            {loading ? (
              <div className="p-6 text-center text-xs text-df-muted bg-df-card border border-df-border rounded-xl">
                Loading memories...
              </div>
            ) : grouped.length === 0 ? (
              <div className="p-8 text-center bg-df-card border border-df-border rounded-xl df-paper-shadow space-y-2">
                <Feather className="w-6 h-6 text-df-secondary mx-auto" />
                <p className="text-sm font-medium text-df-text">Your archive starts here</p>
                <p className="text-xs text-df-muted">Write about today or a memorable achievement on the right.</p>
              </div>
            ) : (
              grouped.map(([month, items]) => (
                <div key={month} className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-df-muted px-1">
                    {month}
                  </p>
                  {items.map((entry) => (
                    <button
                      key={entry._id}
                      onClick={() => populateForm(entry)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                        selectedId === entry._id
                          ? 'bg-df-card border-df-secondary/60 df-paper-shadow'
                          : 'bg-df-card/75 border-df-border hover:bg-df-card'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono text-df-muted">{entry.dateKey}</span>
                        {entry.isMilestone && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-df-secondary">
                            <Star className="w-3 h-3 fill-current" /> Milestone
                          </span>
                        )}
                      </div>
                      <p className="font-serif text-[16px] font-medium text-df-text mt-1 line-clamp-1">
                        {entry.title || entry.biggestAchievement || 'Journal Entry'}
                      </p>
                      <p className="text-xs text-df-muted mt-1 line-clamp-2">
                        {entry.freeFormNotes || entry.highlights?.join(' · ') || 'No narrative written yet.'}
                      </p>
                    </button>
                  ))}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Diary Sheet Editor */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-8 bg-df-card border border-df-border rounded-xl df-paper-shadow p-4 sm:p-8 space-y-5 sm:space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-4 border-b border-df-border">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-df-surface border border-df-border">
                <Calendar className="w-3.5 h-3.5 text-df-muted shrink-0" />
                <input
                  type="date"
                  value={dateKey}
                  onChange={(e) => setDateKey(e.target.value)}
                  className="bg-transparent text-xs font-mono text-df-text focus:outline-none"
                />
              </div>
              <span className="hidden sm:inline text-xs text-df-muted font-serif italic">
                {formatLongDate(dateKey)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsMilestone((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  isMilestone
                    ? 'bg-df-secondary/15 text-df-secondary border-df-secondary/40'
                    : 'bg-df-surface text-df-muted border-df-border hover:text-df-text'
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${isMilestone ? 'fill-current' : ''}`} />
                Milestone Day
              </button>
              {selectedId && (
                <button
                  type="button"
                  onClick={() => handleDelete(selectedId)}
                  className="p-2 rounded-lg text-df-muted hover:text-df-danger hover:bg-df-surface"
                  title="Delete entry"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Give this day a title..."
            className="w-full bg-transparent font-serif text-2xl sm:text-3xl font-medium text-df-text placeholder:text-df-muted/50 focus:outline-none"
          />

          {/* Mood Strip */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-df-muted mr-1">Mood</span>
            {MOODS.map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => setMood(m.value)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                  mood === m.value
                    ? 'bg-df-accentSoft text-df-accent border-df-accent/40'
                    : 'bg-df-bg text-df-muted border-df-border hover:text-df-text'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Biggest Achievement */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-df-muted mb-1.5">
              Notable Achievement
            </label>
            <input
              value={biggestAchievement}
              onChange={(e) => setBiggestAchievement(e.target.value)}
              placeholder="e.g. Shipped the v2 redesign, solved my first Hard graph problem..."
              className="w-full h-10 px-3.5 rounded-lg bg-df-bg border border-df-border text-sm text-df-text placeholder:text-df-muted focus:outline-none focus:ring-2 focus:ring-df-accent/25"
            />
          </div>

          {/* Highlights List */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-df-muted mb-1.5">
              Moments & Activities to Remember
            </label>
            <div className="flex gap-2 mb-2">
              <input
                value={newHighlight}
                onChange={(e) => setNewHighlight(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddHighlight();
                  }
                }}
                placeholder="Add a notable moment and press Enter..."
                className="flex-1 h-9 px-3 rounded-lg bg-df-bg border border-df-border text-xs text-df-text placeholder:text-df-muted focus:outline-none focus:ring-2 focus:ring-df-accent/25"
              />
              <Button type="button" size="sm" variant="secondary" onClick={handleAddHighlight}>
                Add
              </Button>
            </div>
            {highlights.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {highlights.map((h, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-df-surface border border-df-border text-xs text-df-text"
                  >
                    <Sparkles className="w-3 h-3 text-df-secondary" />
                    {h}
                    <button
                      type="button"
                      onClick={() => setHighlights((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-df-muted hover:text-df-danger"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Story Narrative */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-df-muted mb-1.5">
              Story of the Day
            </label>
            <textarea
              value={freeFormNotes}
              onChange={(e) => setFreeFormNotes(e.target.value)}
              rows={9}
              placeholder="Write freely about how today felt, what happened, and what you want your future self to remember..."
              className="w-full p-4 rounded-xl bg-df-bg border border-df-border font-serif text-[16px] leading-relaxed text-df-text placeholder:text-df-muted/60 focus:outline-none focus:ring-2 focus:ring-df-accent/25"
            />
          </div>

          {/* Lesson */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-df-muted mb-1.5">
              One Lesson Taken Away
            </label>
            <input
              value={lessonsLearned}
              onChange={(e) => setLessonsLearned(e.target.value)}
              placeholder="A thought or realization worth keeping..."
              className="w-full h-10 px-3.5 rounded-lg bg-df-bg border border-df-border text-sm text-df-text placeholder:text-df-muted focus:outline-none focus:ring-2 focus:ring-df-accent/25"
            />
          </div>

          <div className="flex items-center justify-end pt-2 border-t border-df-border">
            <Button type="submit" disabled={saving}>
              <Check className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save to Diary'}</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
