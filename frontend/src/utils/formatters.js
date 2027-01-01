import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const cn = (...inputs) => twMerge(clsx(inputs));

export const getTodayKey = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const addDaysKey = (dateKey, days) => {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};

export const formatMinutes = (mins) => {
  const m = Math.max(0, Math.round(Number(mins) || 0));
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem ? `${h}h ${rem}m` : `${h}h`;
};

export const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

export const PRIORITY_META = {
  critical: { label: 'Critical', color: 'text-red-700 dark:text-red-300 bg-red-500/10 border-red-500/25' },
  high: { label: 'High', color: 'text-amber-800 dark:text-amber-300 bg-amber-500/12 border-amber-500/25' },
  medium: { label: 'Medium', color: 'text-slate-700 dark:text-slate-300 bg-slate-500/10 border-slate-500/20' },
  low: { label: 'Low', color: 'text-df-muted bg-df-surface border-df-border' },
};

export const STATUS_META = {
  pending: { label: 'Pending', color: 'text-df-muted bg-df-surface border-df-border' },
  in_progress: { label: 'In Progress', color: 'text-sky-700 dark:text-sky-300 bg-sky-500/10 border-sky-500/25' },
  completed: { label: 'Completed', color: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/25' },
  skipped: { label: 'Skipped', color: 'text-stone-600 dark:text-stone-400 bg-stone-500/10 border-stone-500/20' },
  rescheduled: { label: 'Rescheduled', color: 'text-amber-800 dark:text-amber-300 bg-amber-500/10 border-amber-500/25' },
};

export const DEFAULT_TASK_CATEGORIES = [
  'Career',
  'Study',
  'Fitness',
  'Projects',
  'Personal',
  'Family',
  'Finance',
  'Communication',
  'Other',
];

export const getPasswordStrength = (password = '') => {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  const labels = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong', 'Very strong'];
  return { score, label: labels[score] };
};
