import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { getPasswordStrength } from '../../utils/formatters';

const JOURNEY_STEPS = [
  { num: '01', title: 'Shape your day', desc: 'Quiet priorities, time blocks, and streaks that reward consistency.' },
  { num: '02', title: 'Capture what you study', desc: 'Paste DSA or dev material and let Gemini structure crisp Markdown notes.' },
  { num: '03', title: 'Keep what matters', desc: 'Log milestone moments in your diary so you can relive them years later.' },
];

export const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '' });
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const strength = getPasswordStrength(form.password);
  const passwordsMatch = form.confirmPassword && form.password === form.confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await register(form);
      navigate('/onboarding');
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

        <div className="relative z-10 space-y-8 max-w-md">
          <h2 className="font-serif text-4xl font-medium leading-[1.15]">
            Build a calmer, sharper rhythm for every day.
          </h2>

          <div className="space-y-5 border-l border-[#f4f1ea]/20 pl-5">
            {JOURNEY_STEPS.map((step) => (
              <div key={step.num} className="space-y-1">
                <p className="text-[11px] font-mono tracking-widest text-[#a7d2c3]">{step.num}</p>
                <p className="text-sm font-semibold text-[#f4f1ea]">{step.title}</p>
                <p className="text-xs leading-relaxed text-[#d9d5ca]">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-[#c7c2b6] font-serif italic">
          Free, private, and designed to stay out of your way.
        </p>
      </div>

      {/* Registration Form Panel */}
      <div className="lg:col-span-6 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm space-y-7">
          <div className="space-y-1.5">
            <div className="lg:hidden w-9 h-9 rounded-lg bg-df-accent text-white font-serif font-semibold text-lg flex items-center justify-center mb-3">
              D
            </div>
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-df-text">
              Create your account
            </h1>
            <p className="text-sm text-df-muted">
              Set up your personal desk in under a minute.
            </p>
          </div>

          <div className="rounded-xl bg-df-card border border-df-border p-6 df-paper-shadow">
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-df-danger/10 border border-df-danger/25 text-xs text-df-danger">
                  {error}
                </div>
              )}

              <Input
                label="Full name"
                required
                placeholder="Aarav Sharma"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />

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
                    autoComplete="new-password"
                    placeholder="Min 8 chars, upper, lower & number"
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
                {form.password && (
                  <div className="space-y-1 pt-1">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <div
                          key={n}
                          className={`h-1 flex-1 rounded-full transition-colors ${
                            n <= strength.score
                              ? strength.score >= 4
                                ? 'bg-df-accent'
                                : strength.score >= 3
                                ? 'bg-df-warning'
                                : 'bg-df-danger'
                              : 'bg-df-border'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-[11px] text-df-muted">Strength: {strength.label}</p>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <Input
                  label="Confirm password"
                  type={showPass ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                />
                {passwordsMatch && (
                  <p className="inline-flex items-center gap-1 text-[11px] text-df-accent font-medium">
                    <Check className="w-3 h-3" /> Passwords match
                  </p>
                )}
              </div>

              <Button type="submit" loading={loading} className="w-full h-10 mt-1">
                Create account <ArrowRight className="w-4 h-4" />
              </Button>
            </form>

            <p className="text-xs text-df-muted text-center mt-5">
              Already have an account?{' '}
              <Link to="/login" className="text-df-accent hover:underline font-medium">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
