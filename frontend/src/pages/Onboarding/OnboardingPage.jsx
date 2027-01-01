import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input, Select } from '../../components/ui/Input';
import { Check, Plus, X } from 'lucide-react';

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
  const [theme, setTheme] = useState(user?.theme || 'dark');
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
      toast.success('Workspace configured. Welcome to DAYFORGE.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-df-bg py-10 px-4 flex items-center justify-center">
      <Card className="w-full max-w-2xl space-y-6" padding="p-6 sm:p-8">
        <div>
          <span className="text-xs font-medium uppercase tracking-wider text-df-accent">Workspace Setup</span>
          <h1 className="text-2xl font-semibold text-df-text mt-1">Configure your productivity system</h1>
          <p className="text-sm text-df-muted mt-1">
            Personalize your schedule boundaries and life categories. Everything can be adjusted anytime in Settings.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Display name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          <Input label="Time zone" value={timezone} onChange={(e) => setTimezone(e.target.value)} />
          <Select label="Preferred theme" value={theme} onChange={(e) => setTheme(e.target.value)}>
            <option value="dark">Dark (Refined Charcoal)</option>
            <option value="light">Light (Warm Minimal)</option>
          </Select>
          <Select label="Start of the week" value={weekStartsOn} onChange={(e) => setWeekStartsOn(e.target.value)}>
            <option value="monday">Monday</option>
            <option value="sunday">Sunday</option>
          </Select>
          <Input
            label="Daily available working hours"
            type="number"
            min={1}
            max={18}
            value={dailyAvailableHours}
            onChange={(e) => setDailyAvailableHours(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-df-muted">Life & Development Categories</label>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <span
                key={cat}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-df-surface border border-df-border text-xs text-df-text"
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
              placeholder="Add custom category..."
              className="flex-1 h-9 px-3 rounded-lg bg-df-surface border border-df-border text-sm text-df-text"
            />
            <Button variant="secondary" onClick={addCategory}><Plus className="w-4 h-4" /> Add</Button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-df-muted">Personal goals (optional, one per line)</label>
          <textarea
            rows={3}
            value={goalsText}
            onChange={(e) => setGoalsText(e.target.value)}
            placeholder="Ship my portfolio project&#10;Exercise 4 times a week&#10;Read 12 books this year"
            className="w-full px-3 py-2 rounded-lg bg-df-surface border border-df-border text-sm text-df-text"
          />
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-df-border">
          <Button variant="ghost" onClick={() => finish(true)} disabled={saving}>Skip optional</Button>
          <Button onClick={() => finish(false)} loading={saving}>
            <Check className="w-4 h-4" /> Enter DAYFORGE
          </Button>
        </div>
      </Card>
    </div>
  );
};
