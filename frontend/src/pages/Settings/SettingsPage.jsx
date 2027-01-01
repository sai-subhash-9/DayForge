import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, ShieldCheck, Trash2, Download, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { aiAPI, userAPI } from '../../services/api';
import { Card, Badge } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';

export const SettingsPage = () => {
  const { user, updateProfile, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    displayName: user?.displayName || '',
    timezone: user?.timezone || 'UTC',
    theme: user?.theme || 'dark',
    dailyAvailableHours: user?.dailyAvailableHours || 8,
    weekStartsOn: user?.weekStartsOn || 'monday',
  });

  const [aiStatus, setAiStatus] = useState(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [aiSaving, setAiSaving] = useState(false);

  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState('');

  const loadAI = useCallback(async () => {
    try {
      const res = await aiAPI.status();
      setAiStatus(res.data.data);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadAI();
  }, [loadAI]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await updateProfile({
        ...profile,
        dailyAvailableHours: Number(profile.dailyAvailableHours) || 8,
      });
      toast.success('Profile preferences saved');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveKey = async (e) => {
    e.preventDefault();
    if (!apiKeyInput.trim()) return;
    setAiSaving(true);
    try {
      await aiAPI.saveCredentials({ apiKey: apiKeyInput.trim(), validateNow: true });
      setApiKeyInput('');
      toast.success('Google AI Studio API key validated and encrypted securely');
      loadAI();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAiSaving(false);
    }
  };

  const handleValidateSaved = async () => {
    setAiSaving(true);
    try {
      await aiAPI.validateCredentials();
      toast.success('Saved Google AI Studio API key is valid');
      loadAI();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAiSaving(false);
    }
  };

  const handleDeleteKey = async () => {
    try {
      await aiAPI.deleteCredentials();
      toast.success('Saved Google AI Studio API key deleted');
      loadAI();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const updateAISettings = async (patch) => {
    try {
      await updateProfile({ aiSettings: patch });
      toast.success('AI settings updated');
      loadAI();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    try {
      await userAPI.deleteAccount({ password: deletePassword, confirmationText: deleteConfirm });
      await logout();
      toast.success('Account permanently deleted');
      navigate('/register');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold text-df-text">Settings</h1>
        <p className="text-sm text-df-muted">Manage your profile, Google AI Studio API key, privacy controls, and data exports.</p>
      </div>

      {/* Profile Settings */}
      <Card>
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <h2 className="text-base font-semibold text-df-text">Profile & Schedule</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Display Name" value={profile.displayName} onChange={(e) => setProfile({ ...profile, displayName: e.target.value })} />
            <Input label="Timezone" value={profile.timezone} onChange={(e) => setProfile({ ...profile, timezone: e.target.value })} />
            <Select label="Theme" value={profile.theme} onChange={(e) => setProfile({ ...profile, theme: e.target.value })}>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </Select>
            <Select label="Week Starts On" value={profile.weekStartsOn} onChange={(e) => setProfile({ ...profile, weekStartsOn: e.target.value })}>
              <option value="monday">Monday</option>
              <option value="sunday">Sunday</option>
            </Select>
            <Input
              label="Daily Available Working Hours"
              type="number"
              min={1}
              max={20}
              value={profile.dailyAvailableHours}
              onChange={(e) => setProfile({ ...profile, dailyAvailableHours: e.target.value })}
            />
          </div>
          <Button type="submit">Save Profile</Button>
        </form>
      </Card>

      {/* AI Integration (Google AI Studio / Gemini) */}
      <Card className="space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-df-text flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-df-accent" /> AI Integration (Google AI Studio)
            </h2>
            <p className="text-xs text-df-muted mt-0.5">
              One key powers both AI Coach and Study Notes. Encrypted with AES-256-GCM on the server and never returned to the browser.
            </p>
          </div>
          {aiStatus?.credential?.hasKey && (
            <Badge className="text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10">
              <CheckCircle2 className="w-3 h-3" /> Saved: {aiStatus.credential.maskedKey}
            </Badge>
          )}
        </div>

        <form onSubmit={handleSaveKey} className="space-y-3">
          <label className="block text-xs font-medium text-df-muted">
            {aiStatus?.credential?.hasKey ? 'Rotate / Replace Google AI Studio API Key' : 'Enter your Google AI Studio (Gemini) API Key'}
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <input
                type={showKey ? 'text' : 'password'}
                placeholder="AIza..."
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                className="w-full h-9 pl-3 pr-9 rounded-lg bg-df-surface border border-df-border text-sm text-df-text font-mono"
              />
              <button
                type="button"
                onClick={() => setShowKey((s) => !s)}
                className="absolute right-2.5 top-2 text-df-muted hover:text-df-text"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <Button type="submit" loading={aiSaving}>Save & Validate Key</Button>
          </div>
          <p className="text-[11px] text-df-muted">
            Get a free API key from{' '}
            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="text-df-accent underline">
              Google AI Studio
            </a>
            . No server environment variable needed.
          </p>
        </form>

        {aiStatus?.credential?.hasKey && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" loading={aiSaving} onClick={handleValidateSaved}>
              Re-validate Saved Key
            </Button>
            <Button size="sm" variant="danger" onClick={handleDeleteKey}>
              <Trash2 className="w-3.5 h-3.5" /> Remove Saved Key
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-df-border">
          <Select
            label="Gemini Model"
            value={aiStatus?.settings?.model || 'gemini-3.5-flash-lite'}
            onChange={(e) => updateAISettings({ model: e.target.value })}
          >
            {(aiStatus?.availableModels || [{ id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Recommended · Free Tier)' }]).map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </Select>

          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-2 text-xs text-df-text cursor-pointer">
              <input
                type="checkbox"
                checked={aiStatus?.settings?.enabled !== false}
                onChange={(e) => updateAISettings({ enabled: e.target.checked })}
              />
              Enable AI features across DayForge
            </label>
            <label className="flex items-center gap-2 text-xs text-df-text cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(aiStatus?.settings?.shareJournalsWithAI)}
                onChange={(e) => updateAISettings({ shareJournalsWithAI: e.target.checked })}
              />
              Allow sharing private journal summaries with AI Coach
            </label>
            <label className="flex items-center gap-2 text-xs text-df-text cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(aiStatus?.settings?.shareNotesWithAI)}
                onChange={(e) => updateAISettings({ shareNotesWithAI: e.target.checked })}
              />
              Allow sharing detailed task notes with AI Coach
            </label>
          </div>
        </div>

        {/* AI Usage Metrics */}
        {aiStatus?.usage && (
          <div className="p-3.5 rounded-lg bg-df-surface border border-df-border flex flex-wrap gap-6 text-xs">
            <div><span className="text-df-muted">Total Requests: </span><strong className="text-df-text">{aiStatus.usage.totalRequests}</strong></div>
            <div><span className="text-df-muted">Cached Hits: </span><strong className="text-df-text">{aiStatus.usage.cachedRequests}</strong></div>
            <div><span className="text-df-muted">Total Tokens: </span><strong className="text-df-text font-mono">{aiStatus.usage.totalTokens}</strong></div>
          </div>
        )}
      </Card>

      {/* Data Export & Backup */}
      <Card className="space-y-3">
        <h2 className="text-base font-semibold text-df-text flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-df-success" /> Data Export & Backup
        </h2>
        <p className="text-xs text-df-muted">Download a complete snapshot of your DAYFORGE workspace anytime.</p>
        <div className="flex flex-wrap gap-3">
          <a href={userAPI.exportUrl('json')} target="_blank" rel="noreferrer">
            <Button variant="secondary" size="sm"><Download className="w-3.5 h-3.5" /> Export Full Backup (JSON)</Button>
          </a>
          <a href={userAPI.exportUrl('csv')} target="_blank" rel="noreferrer">
            <Button variant="secondary" size="sm"><Download className="w-3.5 h-3.5" /> Export Tasks (CSV)</Button>
          </a>
        </div>
      </Card>

      {/* Danger Zone: Account Deletion */}
      <Card className="border-red-500/30 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-red-400">Delete Account</h2>
          <p className="text-xs text-df-muted mt-0.5">
            Permanently delete your account, encrypted credentials, tasks, habits, goals, projects, and journals.
          </p>
        </div>
        <form onSubmit={handleDeleteAccount} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Confirm Password"
            type="password"
            required
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
          />
          <Input
            label='Type "DELETE MY ACCOUNT"'
            required
            placeholder="DELETE MY ACCOUNT"
            value={deleteConfirm}
            onChange={(e) => setDeleteConfirm(e.target.value)}
          />
          <div className="sm:col-span-2">
            <Button type="submit" variant="danger">Permanently Delete Account</Button>
          </div>
        </form>
      </Card>
    </div>
  );
};
