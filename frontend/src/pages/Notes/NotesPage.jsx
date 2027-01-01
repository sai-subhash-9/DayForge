import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Plus,
  Search,
  Pin,
  Trash2,
  Download,
  Copy,
  Edit3,
  Eye,
  Send,
  History,
  FolderOpen,
  NotebookPen,
  Loader2,
  Check,
} from 'lucide-react';
import { noteAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { MarkdownView } from '../../components/notes/MarkdownView';

const DEFAULT_CATEGORIES = ['All', 'DSA', 'Dev', 'System Design', 'Core CS', 'General'];
const STYLES = [
  { id: 'structured', label: 'Structured Notes', desc: 'Headings, intuition & takeaways' },
  { id: 'cheatsheet', label: 'Cheat Sheet', desc: 'Compact revision tables & bullets' },
  { id: 'code-first', label: 'Code-First', desc: 'Examples, edge cases & complexity' },
  { id: 'flashcards', label: 'Q&A Flashcards', desc: 'Active recall questions & answers' },
];
const QUICK_TRANSFORMS = [
  { label: 'Simplify', prompt: 'Simplify this note for fast exam revision while keeping all key facts.' },
  { label: 'Add Code Examples', prompt: 'Add clean, practical code examples and edge cases where relevant.' },
  { label: 'Cheat Sheet', prompt: 'Condense this note into a compact cheat sheet with tables and bullet points.' },
  { label: 'Interview Q&A', prompt: 'Append 5 sharp interview questions with concise model answers at the end.' },
  { label: 'Fix & Polish', prompt: 'Improve structure, formatting, clarity, and fix any awkward phrasing.' },
];

export const NotesPage = () => {
  const toast = useToast();
  const [notes, setNotes] = useState([]);
  const [serverCategories, setServerCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [mode, setMode] = useState('read'); // read | edit

  // Editor state
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('DSA');
  const [editContent, setEditContent] = useState('');
  const [saving, setSaving] = useState(false);

  // Follow-up AI state
  const [followUp, setFollowUp] = useState('');
  const [transforming, setTransforming] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [copied, setCopied] = useState(false);

  // Generate Modal state
  const [genOpen, setGenOpen] = useState(false);
  const [genTitle, setGenTitle] = useState('');
  const [genCategory, setGenCategory] = useState('DSA');
  const [genStyle, setGenStyle] = useState('structured');
  const [genSource, setGenSource] = useState('');
  const [generating, setGenerating] = useState(false);

  const loadNotes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await noteAPI.list({
        category: activeCategory === 'All' ? undefined : activeCategory,
        search: search.trim() || undefined,
      });
      const list = res.data.data.notes || [];
      setNotes(list);
      setServerCategories(res.data.data.categories || []);
      setSelectedId((prev) => (prev && list.some((n) => n._id === prev) ? prev : list[0]?._id || null));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [activeCategory, search, toast]);

  useEffect(() => {
    const t = setTimeout(loadNotes, 150);
    return () => clearTimeout(t);
  }, [loadNotes]);

  const categories = useMemo(() => {
    const merged = new Set([...DEFAULT_CATEGORIES, ...serverCategories]);
    return Array.from(merged);
  }, [serverCategories]);

  const activeNote = useMemo(() => notes.find((n) => n._id === selectedId) || null, [notes, selectedId]);

  useEffect(() => {
    if (activeNote) {
      setEditTitle(activeNote.title || '');
      setEditCategory(activeNote.category || 'General');
      setEditContent(activeNote.content || '');
    }
  }, [activeNote]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (genSource.trim().length < 20) {
      toast.error('Paste at least 20 characters of study material.');
      return;
    }
    setGenerating(true);
    try {
      const res = await noteAPI.generate({
        title: genTitle.trim(),
        category: genCategory.trim() || 'General',
        style: genStyle,
        rawSource: genSource,
      });
      const created = res.data.data.note;
      const provider = res.data.data.provider;
      toast.success(
        provider === 'local'
          ? 'Note structured locally. Add a free Gemini/Groq key for full AI.'
          : `Note generated with ${provider.toUpperCase()}`
      );
      setGenOpen(false);
      setGenTitle('');
      setGenSource('');
      setActiveCategory('All');
      setNotes((prev) => [created, ...prev]);
      setSelectedId(created._id);
      setMode('read');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateBlank = async () => {
    try {
      const res = await noteAPI.create({
        title: 'Untitled Study Note',
        category: activeCategory === 'All' ? 'DSA' : activeCategory,
        content: '# Untitled Study Note\n\nStart writing your notes here...',
      });
      const created = res.data.data.note;
      setNotes((prev) => [created, ...prev]);
      setSelectedId(created._id);
      setMode('edit');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveEdit = async () => {
    if (!activeNote) return;
    setSaving(true);
    try {
      const res = await noteAPI.update(activeNote._id, {
        title: editTitle.trim() || 'Untitled Note',
        category: editCategory.trim() || 'General',
        content: editContent,
      });
      const updated = res.data.data.note;
      setNotes((prev) => prev.map((n) => (n._id === updated._id ? updated : n)));
      toast.success('Note saved');
      setMode('read');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleTransform = async (instructionText) => {
    const prompt = (instructionText || followUp).trim();
    if (!activeNote || prompt.length < 3) return;
    setTransforming(true);
    try {
      const res = await noteAPI.transform(activeNote._id, { instruction: prompt });
      const updated = res.data.data.note;
      setNotes((prev) => prev.map((n) => (n._id === updated._id ? updated : n)));
      setFollowUp('');
      setMode('read');
      toast.success(`Updated via ${res.data.data.provider}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setTransforming(false);
    }
  };

  const handleTogglePin = async (note) => {
    try {
      const res = await noteAPI.update(note._id, { isPinned: !note.isPinned });
      const updated = res.data.data.note;
      setNotes((prev) =>
        prev
          .map((n) => (n._id === updated._id ? updated : n))
          .sort((a, b) => Number(b.isPinned) - Number(a.isPinned))
      );
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (noteId) => {
    try {
      await noteAPI.remove(noteId);
      setNotes((prev) => {
        const next = prev.filter((n) => n._id !== noteId);
        if (selectedId === noteId) setSelectedId(next[0]?._id || null);
        return next;
      });
      toast.success('Note deleted');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCopy = () => {
    if (!activeNote) return;
    navigator.clipboard.writeText(activeNote.content || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    if (!activeNote) return;
    const blob = new Blob([activeNote.content || ''], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeNote.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-df-accent mb-1">
            Knowledge Library
          </p>
          <h1 className="text-3xl font-serif font-semibold text-df-text leading-tight">
            Study Notes
          </h1>
          <p className="text-sm text-df-muted mt-1">
            Paste study material to generate structured notes for DSA, Dev, and System Design — then refine with follow-up AI.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button variant="secondary" onClick={handleCreateBlank}>
            <Plus className="w-4 h-4" /> Blank Note
          </Button>
          <Button onClick={() => setGenOpen(true)}>
            <Sparkles className="w-4 h-4" /> Generate with AI
          </Button>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors border ${
                activeCategory === cat
                  ? 'bg-df-accent text-white border-df-accent'
                  : 'bg-df-card text-df-muted border-df-border hover:text-df-text hover:bg-df-surface'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-df-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes or tags..."
            className="w-full h-9 pl-8 pr-3 rounded-lg bg-df-card border border-df-border text-xs text-df-text placeholder:text-df-muted focus:outline-none focus:ring-2 focus:ring-df-accent/25"
          />
        </div>
      </div>

      {/* Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left List */}
        <div className="lg:col-span-4 space-y-2 max-h-[calc(100vh-250px)] overflow-y-auto pr-1">
          {loading ? (
            <div className="p-8 text-center text-sm text-df-muted bg-df-card border border-df-border rounded-xl">
              Loading notes...
            </div>
          ) : notes.length === 0 ? (
            <div className="p-8 text-center bg-df-card border border-df-border rounded-xl df-paper-shadow space-y-3">
              <div className="w-10 h-10 mx-auto rounded-full bg-df-accentSoft flex items-center justify-center text-df-accent">
                <FolderOpen className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-df-text">No notes yet</p>
              <p className="text-xs text-df-muted">
                Paste any lecture, docs, or DSA explanation to create clean structured notes.
              </p>
              <Button size="sm" onClick={() => setGenOpen(true)}>
                <Sparkles className="w-3.5 h-3.5" /> Generate First Note
              </Button>
            </div>
          ) : (
            notes.map((note) => {
              const isSelected = note._id === selectedId;
              return (
                <button
                  key={note._id}
                  onClick={() => {
                    setSelectedId(note._id);
                    setMode('read');
                  }}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                    isSelected
                      ? 'bg-df-card border-df-accent/50 df-paper-shadow'
                      : 'bg-df-card/70 border-df-border hover:bg-df-card hover:border-df-border'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide bg-df-surface text-df-muted">
                      {note.category}
                    </span>
                    {note.isPinned && <Pin className="w-3.5 h-3.5 text-df-secondary shrink-0" />}
                  </div>
                  <h3 className="text-sm font-semibold text-df-text mt-2 line-clamp-1">{note.title}</h3>
                  <p className="text-xs text-df-muted mt-1 line-clamp-2">
                    {note.summary || note.content?.replace(/[#*`>]/g, '').slice(0, 120)}
                  </p>
                  <div className="flex items-center justify-between mt-2.5 text-[11px] text-df-muted">
                    <span>{new Date(note.updatedAt).toLocaleDateString()}</span>
                    <span className="font-mono text-[10px] uppercase">{note.aiProviderUsed || 'manual'}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Reader / Editor */}
        <div className="lg:col-span-8">
          {!activeNote ? (
            <div className="p-12 text-center bg-df-card border border-df-border rounded-xl df-paper-shadow">
              <NotebookPen className="w-8 h-8 text-df-muted mx-auto mb-3" />
              <p className="text-sm text-df-muted">Select a note or generate a new one to begin reading and transforming.</p>
            </div>
          ) : (
            <div className="bg-df-card border border-df-border rounded-xl df-paper-shadow overflow-hidden flex flex-col">
              {/* Toolbar */}
              <div className="px-5 py-3 border-b border-df-border bg-df-surface/40 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setMode('read')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium ${
                      mode === 'read' ? 'bg-df-card text-df-text border border-df-border' : 'text-df-muted hover:text-df-text'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" /> Read
                  </button>
                  <button
                    onClick={() => setMode('edit')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium ${
                      mode === 'edit' ? 'bg-df-card text-df-text border border-df-border' : 'text-df-muted hover:text-df-text'
                    }`}
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  {activeNote.aiHistory?.length > 0 && (
                    <button
                      onClick={() => setShowHistory((h) => !h)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-df-muted hover:text-df-text"
                    >
                      <History className="w-3.5 h-3.5" /> History ({activeNote.aiHistory.length})
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleTogglePin(activeNote)}
                    className={`p-1.5 rounded-md hover:bg-df-surface ${activeNote.isPinned ? 'text-df-secondary' : 'text-df-muted'}`}
                    title="Pin note"
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={handleCopy} className="p-1.5 rounded-md text-df-muted hover:text-df-text hover:bg-df-surface" title="Copy Markdown">
                    {copied ? <Check className="w-3.5 h-3.5 text-df-success" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button onClick={handleDownload} className="p-1.5 rounded-md text-df-muted hover:text-df-text hover:bg-df-surface" title="Download .md">
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => handleDelete(activeNote._id)} className="p-1.5 rounded-md text-df-muted hover:text-df-danger hover:bg-df-surface" title="Delete note">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* AI History Drawer */}
              {showHistory && activeNote.aiHistory?.length > 0 && (
                <div className="px-5 py-3 border-b border-df-border bg-df-surface/30 space-y-1.5 max-h-40 overflow-y-auto">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-df-muted">Transformation Log</p>
                  {activeNote.aiHistory.slice().reverse().map((h, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs gap-3">
                      <span className="text-df-text truncate">{h.instruction}</span>
                      <span className="text-[10px] font-mono text-df-muted shrink-0">
                        {h.provider} · {new Date(h.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Content Area */}
              <div className="p-5 sm:p-7 min-h-[380px] max-h-[58vh] overflow-y-auto">
                {mode === 'edit' ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="Note title"
                        className="sm:col-span-2 h-10 px-3 rounded-lg bg-df-bg border border-df-border text-sm font-medium text-df-text focus:outline-none focus:ring-2 focus:ring-df-accent/25"
                      />
                      <input
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value)}
                        placeholder="Category (DSA, Dev...)"
                        className="h-10 px-3 rounded-lg bg-df-bg border border-df-border text-sm text-df-text focus:outline-none focus:ring-2 focus:ring-df-accent/25"
                      />
                    </div>
                    <textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      rows={16}
                      className="w-full p-3.5 rounded-lg bg-df-bg border border-df-border font-mono text-xs leading-relaxed text-df-text focus:outline-none focus:ring-2 focus:ring-df-accent/25"
                    />
                    <div className="flex justify-end gap-2">
                      <Button variant="secondary" onClick={() => setMode('read')}>Cancel</Button>
                      <Button onClick={handleSaveEdit} disabled={saving}>
                        {saving ? 'Saving...' : 'Save Changes'}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      <span className="px-2 py-0.5 rounded bg-df-accentSoft text-df-accent text-[11px] font-medium">
                        {activeNote.category}
                      </span>
                      {activeNote.tags?.map((t) => (
                        <span key={t} className="px-2 py-0.5 rounded bg-df-surface text-df-muted text-[11px]">
                          #{t}
                        </span>
                      ))}
                    </div>
                    <MarkdownView content={activeNote.content} />
                  </div>
                )}
              </div>

              {/* Follow-up AI Transform Bar */}
              <div className="px-5 py-4 border-t border-df-border bg-df-surface/35 space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_TRANSFORMS.map((chip) => (
                    <button
                      key={chip.label}
                      disabled={transforming}
                      onClick={() => handleTransform(chip.prompt)}
                      className="px-2.5 py-1 rounded-full bg-df-card border border-df-border text-[11px] font-medium text-df-muted hover:text-df-accent hover:border-df-accent/40 transition-colors disabled:opacity-50"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleTransform();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    value={followUp}
                    onChange={(e) => setFollowUp(e.target.value)}
                    disabled={transforming}
                    placeholder="Ask AI to edit or transform this note (e.g. 'Add Java code + dry run table')..."
                    className="flex-1 h-9 px-3 rounded-lg bg-df-card border border-df-border text-xs text-df-text placeholder:text-df-muted focus:outline-none focus:ring-2 focus:ring-df-accent/25"
                  />
                  <Button type="submit" size="sm" disabled={transforming || followUp.trim().length < 3}>
                    {transforming ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    <span>Transform</span>
                  </Button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Generate from Study Content Modal */}
      <Modal open={genOpen} onClose={() => setGenOpen(false)} title="Generate Structured Study Notes" maxWidth="max-w-2xl">
        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-df-muted mb-1">Title (optional)</label>
              <input
                value={genTitle}
                onChange={(e) => setGenTitle(e.target.value)}
                placeholder="e.g. Sliding Window Pattern"
                className="w-full h-9 px-3 rounded-lg bg-df-bg border border-df-border text-sm text-df-text focus:outline-none focus:ring-2 focus:ring-df-accent/25"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-df-muted mb-1">Category</label>
              <input
                value={genCategory}
                onChange={(e) => setGenCategory(e.target.value)}
                list="df-note-categories"
                placeholder="DSA, Dev, System Design..."
                className="w-full h-9 px-3 rounded-lg bg-df-bg border border-df-border text-sm text-df-text focus:outline-none focus:ring-2 focus:ring-df-accent/25"
              />
              <datalist id="df-note-categories">
                {DEFAULT_CATEGORIES.filter((c) => c !== 'All').map((c) => <option key={c} value={c} />)}
              </datalist>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-df-muted mb-1.5">Note Format</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {STYLES.map((s) => (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => setGenStyle(s.id)}
                  className={`text-left p-2.5 rounded-lg border transition-colors ${
                    genStyle === s.id
                      ? 'bg-df-accentSoft border-df-accent text-df-accent'
                      : 'bg-df-bg border-df-border text-df-muted hover:text-df-text'
                  }`}
                >
                  <p className="text-xs font-semibold">{s.label}</p>
                  <p className="text-[10px] opacity-80 mt-0.5">{s.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-df-muted mb-1">Paste Study Content</label>
            <textarea
              value={genSource}
              onChange={(e) => setGenSource(e.target.value)}
              rows={9}
              required
              placeholder="Paste raw article text, lecture notes, textbook excerpts, or documentation here..."
              className="w-full p-3 rounded-lg bg-df-bg border border-df-border text-sm text-df-text placeholder:text-df-muted focus:outline-none focus:ring-2 focus:ring-df-accent/25"
            />
          </div>

          <p className="text-[11px] text-df-muted">
            Zero-cost AI ready: works offline with smart structuring, and automatically upgrades when you add a free-tier <code className="font-mono">GEMINI_API_KEY</code> or <code className="font-mono">GROQ_API_KEY</code>.
          </p>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" onClick={() => setGenOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={generating}>
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{generating ? 'Generating...' : 'Generate Note'}</span>
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
