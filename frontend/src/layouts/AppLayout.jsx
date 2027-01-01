import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Sun,
  CheckSquare,
  Repeat,
  CalendarDays,
  Target,
  FolderKanban,
  Timer,
  Sparkles,
  BarChart3,
  BookOpen,
  NotebookPen,
  Feather,
  Trophy,
  Settings,
  Search,
  Plus,
  Moon,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { taskAPI } from '../services/api';
import { GlobalSearchModal } from '../components/modals/GlobalSearchModal';
import { TaskModal } from '../components/modals/TaskModal';

const NAV_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
      { to: '/my-day', label: 'My Day', icon: Sun },
      { to: '/tasks', label: 'Tasks', icon: CheckSquare },
      { to: '/focus', label: 'Focus Timer', icon: Timer },
    ],
  },
  {
    label: 'Knowledge',
    items: [
      { to: '/notes', label: 'Study Notes', icon: NotebookPen },
      { to: '/diary', label: 'Diary', icon: Feather },
      { to: '/reviews', label: 'Reviews', icon: BookOpen },
      { to: '/habits', label: 'Habits', icon: Repeat },
    ],
  },
  {
    label: 'Growth',
    items: [
      { to: '/calendar', label: 'Calendar', icon: CalendarDays },
      { to: '/goals', label: 'Goals', icon: Target },
      { to: '/projects', label: 'Projects', icon: FolderKanban },
      { to: '/ai-coach', label: 'AI Coach', icon: Sparkles },
      { to: '/analytics', label: 'Analytics', icon: BarChart3 },
      { to: '/achievements', label: 'Milestones', icon: Trophy },
    ],
  },
];

export const AppLayout = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickTaskOpen, setQuickTaskOpen] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleQuickCreate = async (payload) => {
    await taskAPI.create(payload);
    toast.success('Task added');
  };

  const renderNav = (onSelect) => (
    <nav className="flex-1 px-2.5 py-3 space-y-5 overflow-y-auto">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          {!collapsed && (
            <p className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-df-muted/80">
              {group.label}
            </p>
          )}
          <div className="space-y-0.5">
            {group.items.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={onSelect}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                    isActive
                      ? 'bg-df-accentSoft text-df-accent'
                      : 'text-df-muted hover:text-df-text hover:bg-df-surface/90'
                  }`
                }
              >
                <Icon className="w-[16px] h-[16px] shrink-0" strokeWidth={1.85} />
                {!collapsed && <span className="truncate">{label}</span>}
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-df-bg text-df-text">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-df-border bg-df-surface/45 transition-all duration-200 ${
          collapsed ? 'w-[68px]' : 'w-[236px]'
        }`}
      >
        <div className="h-14 px-3.5 flex items-center justify-between border-b border-df-border">
          {!collapsed && (
            <button onClick={() => navigate('/dashboard')} className="flex items-center gap-2.5 text-left">
              <div className="w-7 h-7 rounded-lg bg-df-accent flex items-center justify-center text-white font-serif font-semibold text-base">
                D
              </div>
              <span className="font-serif text-[17px] font-semibold tracking-tight text-df-text">
                DayForge
              </span>
            </button>
          )}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-md text-df-muted hover:text-df-text hover:bg-df-surface"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        {renderNav(undefined)}

        <div className="p-2.5 border-t border-df-border space-y-1">
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                isActive ? 'bg-df-accentSoft text-df-accent' : 'text-df-muted hover:text-df-text hover:bg-df-surface'
              }`
            }
          >
            <Settings className="w-4 h-4 shrink-0" strokeWidth={1.85} />
            {!collapsed && <span>Settings</span>}
          </NavLink>

          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-xs font-semibold text-df-text truncate">
                  {user?.displayName || user?.fullName}
                </p>
                <p className="text-[11px] text-df-muted">
                  Level {user?.level || 1} · {user?.xp || 0} XP
                </p>
              </div>
            )}
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-md text-df-muted hover:text-df-danger hover:bg-df-surface"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/45 backdrop-blur-[1px]" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-64 bg-df-card border-r border-df-border flex flex-col">
            <div className="h-14 px-4 flex items-center justify-between border-b border-df-border">
              <span className="font-serif font-semibold text-lg">DayForge</span>
              <button onClick={() => setMobileOpen(false)} className="p-1 text-df-muted">
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderNav(() => setMobileOpen(false))}
            <div className="p-3 border-t border-df-border flex items-center justify-between">
              <NavLink to="/settings" onClick={() => setMobileOpen(false)} className="text-xs text-df-muted hover:text-df-text flex items-center gap-1.5">
                <Settings className="w-3.5 h-3.5" /> Settings
              </NavLink>
              <button onClick={handleLogout} className="text-xs text-df-danger flex items-center gap-1">
                <LogOut className="w-3.5 h-3.5" /> Sign out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 px-4 lg:px-7 border-b border-df-border bg-df-bg/85 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-md text-df-muted hover:text-df-text hover:bg-df-surface"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 h-8.5 py-1.5 px-3 rounded-lg bg-df-card border border-df-border text-xs text-df-muted hover:text-df-text transition-colors w-44 sm:w-64 df-paper-shadow"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="flex-1 text-left truncate">Search workspace...</span>
              <kbd className="hidden sm:inline text-[10px] px-1.5 py-0.5 rounded bg-df-surface border border-df-border font-mono">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/notes')}
              className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-df-border bg-df-card hover:bg-df-surface text-df-text text-xs font-medium transition-colors"
            >
              <NotebookPen className="w-3.5 h-3.5 text-df-accent" />
              <span>New Note</span>
            </button>
            <button
              onClick={() => setQuickTaskOpen(true)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-df-accent hover:bg-df-accentHover text-white text-xs font-medium transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Quick Task</span>
            </button>
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-df-card border border-df-border text-df-muted hover:text-df-text transition-colors"
              title="Toggle light/dark theme"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <TaskModal open={quickTaskOpen} onClose={() => setQuickTaskOpen(false)} onSave={handleQuickCreate} />
    </div>
  );
};
