import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Plus, X, Sun, Moon, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input, Select } from '../../components/ui/Input';

const DEFAULT_CATEGORIES = [
  'Career and Technical Development',
  'Fitness and Health',
  'Education and Projects',
  'Communication and Personality',
  'Personal Development',
  'Family and Relationships',
  'Financial Development',
];

export const OnboardingPage = () => {
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState(user?.displayName || user?.fullName?.split(' ')[0] || '');
  const [timezone, setTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
  const [theme, setTheme] = useState(user?.theme || 'light');
  const [dailyAvailableHours, setDailyAvailableHours] = useState(user?.dailyAvailableHours || 8);
  const [weekStartsOn, setWeekStartsOn] = useState(user?.weekStartsOn || 'monday');
  const [categories, setCategories] = useState(user?.categories?.length ? user.categories : DEFAULT_CATEGORIES);
  const [newCat, setNewCat] = useState('');
  const [goalsText, setGoalsText] = useState('');
  const [saving, setSaving] = useState(false);

  const addCategory = () => {
    const trimmed = newCat.trim();
    if (!trimmed || categories.includes(trimmed)) return;
    setCategories([...categories, trimmed]);
    setNewCat('');
  };

  const finish = async (skipOptional = false) => {
    setSaving(true);
    try {
      await updateProfile({
        displayName: displayName.trim() || user?.fullName?.split(' ')[0] || 'User',
        timezone,
        theme,
        dailyAvailableHours: Number(dailyAvailableHours) || 8,
        weekStartsOn,
        categories,
        personalGoalsSummary: skipOptional
          ? []
          : goalsText.split('\n').map((s) => s.trim()).filter(Boolean),
        onboardingCompleted: true,
      });
      toast.success('Your desk is ready. Welcome to DayForge.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-df-bg py-10 px-4 flex items-center justify-center">
      <Card className="w-full max-w-2xl space-y-7" padding="p-6 sm:p-9">
        <div className="space-y-1.5 border-b border-df-border pb-5">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-lg bg-df-accent text-white font-serif font-semibold flex items-center justify-center text-sm">
              D
            </div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-df-accent">
              First-time setup
            </span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-df-text leading-tight">
            Shape your desk around your day
          </h1>
          <p className="text-sm text-df-muted">
            Everything here can be refined anytime in Settings.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="What should we call you?" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          <Input label="Time zone" value={timezone} onChange={(e) => setTimezone(e.target.value)} />
          <Select label="Start of the week" value={weekStartsOn} onChange={(e) => setWeekStartsOn(e.target.value)}>
            <option value="monday">Monday</option>
            <option value="sunday">Sunday</option>
          </Select>
          <Input
            label="Focused hours available per day"
            type="number"
            min={1}
            max={18}
            value={dailyAvailableHours}
            onChange={(e) => setDailyAvailableHours(e.target.value)}
          />
        </div>

        {/* Visual Theme Picker */}
        <div className="space-y-2">
          <label className="block text-xs font-medium text-df-muted">Appearance</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`p-3.5 rounded-xl border text-left flex items-center gap-3 transition-all ${
                theme === 'light'
                  ? 'border-df-accent bg-df-accentSoft/60'
                  : 'border-df-border bg-df-bg hover:border-df-accent/40'
              }`}
            >
              <div className="w-9 h-9 rounded-lg bg-[#f6f4ef] border border-[#e1dcd2] flex items-center justify-center text-[#2b5b4e]">
                <Sun className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-df-text">Warm Paper</p>
                <p className="text-[11px] text-df-muted">Calm daylight editorial</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`p-3.5 rounded-xl border text-left flex items-center gap-3 transition-all ${
                theme === 'dark'
                  ? 'border-df-accent bg-df-accentSoft/60'
                  : 'border-df-border bg-df-bg hover:border-df-accent/40'
              }`}
            >
              <div className="w-9 h-9 rounded-lg bg-[#141513] border border-[#31352f] flex items-center justify-center text-[#6fa393]">
                <Moon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-df-text">Deep Charcoal</p>
                <p className="text-[11px] text-df-muted">Quiet late-night focus</p>
              </div>
            </button>
          </div>
        </div>

        {/* Categories */}
        <div className="space-y-2.5">
          <label className="block text-xs font-medium text-df-muted">Life & Focus Areas</label>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <span
                key={cat}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-df-bg border border-df-border text-xs text-df-text"
              >
                {cat}
                {categories.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setCategories(categories.filter((c) => c !== cat))}
                    className="text-df-muted hover:text-df-danger"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
          <div className="flex gap-2 pt-1">
            <input
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCategory();
                }
              }}
              placeholder="Add custom focus area..."
              className="flex-1 h-9 px-3 rounded-lg bg-df-bg border border-df-border text-sm text-df-text focus:outline-none focus:ring-2 focus:ring-df-accent/25"
            />
            <Button variant="secondary" onClick={addCategory}><Plus className="w-4 h-4" /> Add</Button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-df-muted">
            Current intentions (optional, one per line)
          </label>
          <textarea
            rows={3}
            value={goalsText}
            onChange={(e) => setGoalsText(e.target.value)}
            placeholder="Solve 100 DSA problems&#10;Ship my side project&#10;Write in my diary twice a week"
            className="w-full px-3.5 py-2.5 rounded-xl bg-df-bg border border-df-border text-sm text-df-text focus:outline-none focus:ring-2 focus:ring-df-accent/25"
          />
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-df-border">
          <Button variant="ghost" onClick={() => finish(true)} disabled={saving}>Skip optional</Button>
          <Button onClick={() => finish(false)} loading={saving}>
            <Check className="w-4 h-4" /> Open DayForge <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </Card>
    </div>
  );
};
