import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { getPasswordStrength } from '../../utils/formatters';

export const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '' });
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const strength = getPasswordStrength(form.password);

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
    <div className="min-h-screen flex items-center justify-center bg-df-bg px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-xl bg-df-accent text-white font-bold text-lg flex items-center justify-center mx-auto">
            D
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-df-text">Create your DAYFORGE account</h1>
          <p className="text-sm text-df-muted">Build your personal operating system for measurable growth.</p>
        </div>

        <div className="rounded-xl bg-df-card border border-df-border p-6 shadow-subtle">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-400">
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
                  placeholder="Min 8 chars, upper, lower & number"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full h-9 pl-3 pr-9 rounded-lg bg-df-surface border border-df-border text-sm text-df-text focus:outline-none focus:border-df-accent"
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
                        className={`h-1 flex-1 rounded-full ${
                          n <= strength.score
                            ? strength.score >= 4
                              ? 'bg-emerald-500'
                              : strength.score >= 3
                              ? 'bg-amber-500'
                              : 'bg-red-500'
                            : 'bg-df-border'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-df-muted">Strength: {strength.label}</p>
                </div>
              )}
            </div>

            <Input
              label="Confirm password"
              type={showPass ? 'text' : 'password'}
              required
              placeholder="Re-enter your password"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            />

            <Button type="submit" loading={loading} className="w-full h-10">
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
  );
};
