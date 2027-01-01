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

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/my-day', label: 'My Day', icon: Sun },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/habits', label: 'Habits', icon: Repeat },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/focus', label: 'Focus', icon: Timer },
  { to: '/ai-coach', label: 'AI Coach', icon: Sparkles },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/reviews', label: 'Daily Reviews', icon: BookOpen },
  { to: '/achievements', label: 'Achievements', icon: Trophy },
  { to: '/settings', label: 'Settings', icon: Settings },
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
    toast.success('Task added via Quick Capture');
  };

  const renderNav = (onSelect) => (
    <nav className="flex-1 px-2.5 py-3 space-y-0.5 overflow-y-auto">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onSelect}
          className={({ isActive }) =>
            `flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${
              isActive
                ? 'bg-df-accent/12 text-df-accent'
                : 'text-df-muted hover:text-df-text hover:bg-df-surface'
            }`
          }
        >
          <Icon className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="truncate">{label}</span>}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-df-bg text-df-text">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-df-border bg-df-surface/60 transition-all duration-200 ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        <div className="h-14 px-3.5 flex items-center justify-between border-b border-df-border">
          {!collapsed && (
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-df-accent flex items-center justify-center text-white text-xs font-bold">
                D
              </div>
              <span className="font-semibold tracking-tight text-sm">DAYFORGE</span>
            </div>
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

        <div className="p-3 border-t border-df-border">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              {!collapsed && (
                <>
                  <p className="text-xs font-medium text-df-text truncate">{user?.displayName || user?.fullName}</p>
                  <p className="text-[11px] text-df-muted">Level {user?.level || 1} · {user?.xp || 0} XP</p>
                </>
              )}
            </div>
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
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-64 bg-df-card border-r border-df-border flex flex-col">
            <div className="h-14 px-4 flex items-center justify-between border-b border-df-border">
              <span className="font-semibold text-sm">DAYFORGE</span>
              <button onClick={() => setMobileOpen(false)} className="p-1 text-df-muted">
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderNav(() => setMobileOpen(false))}
            <div className="p-3 border-t border-df-border flex items-center justify-between">
              <span className="text-xs text-df-muted">Lv.{user?.level || 1} · {user?.xp || 0} XP</span>
              <button onClick={handleLogout} className="text-xs text-df-danger flex items-center gap-1">
                <LogOut className="w-3.5 h-3.5" /> Sign out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 px-4 lg:px-6 border-b border-df-border bg-df-bg/80 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-md text-df-muted hover:text-df-text hover:bg-df-surface"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 h-8 px-3 rounded-lg bg-df-surface border border-df-border text-xs text-df-muted hover:text-df-text transition-colors w-44 sm:w-64"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="flex-1 text-left truncate">Search workspace...</span>
              <kbd className="hidden sm:inline text-[10px] px-1.5 py-0.5 rounded bg-df-card border border-df-border">⌘K</kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setQuickTaskOpen(true)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-df-accent hover:bg-df-accentHover text-white text-xs font-medium transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Quick Capture</span>
            </button>
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-df-surface border border-df-border text-df-muted hover:text-df-text"
              title="Toggle light/dark theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <TaskModal open={quickTaskOpen} onClose={() => setQuickTaskOpen(false)} onSave={handleQuickCreate} />
    </div>
  );
};
