import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, NotebookPen, Feather, Target } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';

export const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '', rememberMe: true });
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const u = await login(form);
      navigate(u.onboardingCompleted ? '/dashboard' : '/onboarding');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-df-bg">
      {/* Calm Editorial Brand Panel */}
      <div className="hidden lg:flex lg:col-span-6 bg-[#244c41] text-[#f4f1ea] p-12 flex-col justify-between relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.06] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(#f4f1ea 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />
        <div className="relative z-10 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#f4f1ea]/15 border border-[#f4f1ea]/25 flex items-center justify-center font-serif text-lg font-semibold">
            D
          </div>
          <span className="font-serif text-xl font-semibold tracking-tight">DayForge</span>
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <h2 className="font-serif text-4xl font-medium leading-[1.15]">
            A quiet desk for your tasks, study notes, and life&apos;s best days.
          </h2>
          <div className="space-y-4 pt-2 text-sm text-[#e4e0d6]">
            <div className="flex items-start gap-3">
              <Target className="w-4 h-4 mt-0.5 text-[#a7d2c3] shrink-0" />
              <p>Shape your day with calm priorities, focus sessions, and satisfying streaks.</p>
            </div>
            <div className="flex items-start gap-3">
              <NotebookPen className="w-4 h-4 mt-0.5 text-[#a7d2c3] shrink-0" />
              <p>Turn raw DSA & dev study material into clean Markdown notes with Gemini AI.</p>
            </div>
            <div className="flex items-start gap-3">
              <Feather className="w-4 h-4 mt-0.5 text-[#a7d2c3] shrink-0" />
              <p>Keep a timeless diary of milestones and moments worth reliving later.</p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-[#c7c2b6] font-serif italic">
          &ldquo;We are what we repeatedly do. Excellence, then, is not an act, but a habit.&rdquo;
        </p>
      </div>

      {/* Sign In Form Panel */}
      <div className="lg:col-span-6 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm space-y-7">
          <div className="space-y-1.5">
            <div className="lg:hidden w-9 h-9 rounded-lg bg-df-accent text-white font-serif font-semibold text-lg flex items-center justify-center mb-3">
              D
            </div>
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-df-text">
              Welcome back
            </h1>
            <p className="text-sm text-df-muted">Sign in to continue where you left off.</p>
          </div>

          <div className="rounded-xl bg-df-card border border-df-border p-6 df-paper-shadow">
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-df-danger/10 border border-df-danger/25 text-xs text-df-danger">
                  {error}
                </div>
              )}

              <Input
                label="Email address"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-df-muted">Password</label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full h-9 pl-3 pr-9 rounded-lg bg-df-bg border border-df-border text-sm text-df-text focus:outline-none focus:ring-2 focus:ring-df-accent/25"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((s) => !s)}
                    className="absolute right-2.5 top-2 text-df-muted hover:text-df-text"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-df-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.rememberMe}
                  onChange={(e) => setForm({ ...form, rememberMe: e.target.checked })}
                  className="accent-df-accent"
                />
                Remember me for 30 days
              </label>

              <Button type="submit" loading={loading} className="w-full h-10">
                Sign in <ArrowRight className="w-4 h-4" />
              </Button>
            </form>

            <p className="text-xs text-df-muted text-center mt-5">
              New to DayForge?{' '}
              <Link to="/register" className="text-df-accent hover:underline font-medium">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
