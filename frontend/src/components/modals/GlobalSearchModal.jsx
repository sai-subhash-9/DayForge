import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '../ui/Modal';
import { extrasAPI } from '../../services/api';
import { Search, CheckSquare, Repeat, FolderKanban, Target, BookOpen } from 'lucide-react';

export const GlobalSearchModal = ({ open, onClose }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults(null);
      return;
    }
  }, [open]);

  useEffect(() => {
    if (!query.trim()) {
      setResults(null);
      return;
    }
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await extrasAPI.search(query.trim());
        setResults(res.data.data);
      } catch {
        setResults(null);
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => clearTimeout(t);
  }, [query]);

  const go = (path) => {
    onClose();
    navigate(path);
  };

  return (
    <Modal open={open} onClose={onClose} title="Global Search" subtitle="Search tasks, habits, projects, goals, and journal entries">
      <div className="space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-df-muted absolute left-3 top-2.5" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type to search across DAYFORGE..."
            className="w-full h-9 pl-9 pr-3 rounded-lg bg-df-surface border border-df-border text-sm text-df-text focus:outline-none focus:border-df-accent"
          />
        </div>

        {loading && <p className="text-xs text-df-muted">Searching...</p>}

        {results && (
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {[
              { key: 'tasks', label: 'Tasks', icon: CheckSquare, path: '/tasks', titleKey: 'title' },
              { key: 'habits', label: 'Habits', icon: Repeat, path: '/habits', titleKey: 'name' },
              { key: 'projects', label: 'Projects', icon: FolderKanban, path: '/projects', titleKey: 'name' },
              { key: 'goals', label: 'Goals', icon: Target, path: '/goals', titleKey: 'title' },
              { key: 'journals', label: 'Journals', icon: BookOpen, path: '/reviews', titleKey: 'dateKey' },
            ].map(({ key, label, icon: Icon, path, titleKey }) => {
              const items = results[key] || [];
              if (!items.length) return null;
              return (
                <div key={key} className="space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-df-muted">
                    <Icon className="w-3.5 h-3.5" /> {label}
                  </div>
                  {items.map((item) => (
                    <button
                      key={item._id}
                      onClick={() => go(path)}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-df-surface text-sm text-df-text flex items-center justify-between"
                    >
                      <span className="truncate">{item[titleKey]}</span>
                      {item.status && <span className="text-xs text-df-muted">{item.status}</span>}
                    </button>
                  ))}
                </div>
              );
            })}
            {Object.values(results).every((arr) => arr.length === 0) && (
              <p className="text-xs text-df-muted text-center py-6">No matching items found.</p>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
