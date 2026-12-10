import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Wallet, Loader2, AlertCircle, Sparkles, ArrowRight } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex">
      <div className="hidden lg:flex w-1/2 relative overflow-hidden border-r border-white/5">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(37,99,235,0.25),transparent_60%)]" />
        <div className="absolute -bottom-40 -left-40 w-[500px] h-[500px] rounded-full bg-blue-600/10 blur-3xl" />
        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
              <Wallet className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-semibold tracking-tight">SpendWise</span>
          </div>
          <div className="space-y-6">
            <h2 className="text-4xl font-semibold leading-tight tracking-tight max-w-md">
              Every rupee, tracked beautifully.
            </h2>
            <div className="grid grid-cols-2 gap-4 max-w-md">
              {[
                { label: 'UPI payments', value: 'Instant' },
                { label: 'Categories', value: '5 smart' },
                { label: 'Budget alerts', value: 'Live' },
                { label: 'Reports', value: 'Yearly' },
              ].map((s) => (
                <div key={s.label} className="rounded-xl bg-white/5 border border-white/10 p-4 backdrop-blur">
                  <p className="text-xs text-neutral-400">{s.label}</p>
                  <p className="text-sm font-semibold text-blue-400 mt-1">{s.value}</p>
                </div>
              ))}
            </div>
          </div>
          <p className="text-xs text-neutral-500">Smart Expense & UPI Tracker</p>
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center">
              <Wallet className="w-4.5 h-4.5 text-white" />
            </div>
            <span className="text-lg font-semibold">SpendWise</span>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="text-neutral-400 mt-2 mb-8 text-sm">{subtitle}</p>
          {children}
          <div className="mt-6 text-sm text-neutral-400 text-center">{footer}</div>
        </div>
      </div>
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-sm text-red-300">
      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

const inputClass =
  'w-full rounded-lg bg-neutral-900 border border-neutral-800 px-3.5 py-2.5 text-sm placeholder:text-neutral-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<'form' | 'demo' | null>(null);

  const handleResponse = (data: { access_token: string; user?: { name?: string; email?: string } }) => {
    login(data.access_token, {
      name: data.user?.name ?? data.user?.email ?? (email || 'User'),
      email: data.user?.email ?? email,
    });
    navigate('/dashboard');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy('form');
    try {
      const data = await api<{ access_token: string; user?: { name?: string; email?: string } }>(
        '/api/auth/login',
        { method: 'POST', body: { email, password }, auth: false },
      );
      handleResponse(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
      setBusy(null);
    }
  };

  const demoLogin = async () => {
    setError('');
    setBusy('demo');
    try {
      const data = await api<{ access_token: string; user?: { name?: string; email?: string } }>(
        '/api/auth/demo',
        { method: 'POST', auth: false },
      );
      handleResponse(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
      setBusy(null);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to track your expenses and budgets."
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="text-blue-400 hover:text-blue-300 font-medium">
            Create an account
          </Link>
        </>
      }
    >
      <button
        onClick={demoLogin}
        disabled={busy !== null}
        className="w-full flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition mb-6"
      >
        {busy === 'demo' ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Sparkles className="w-4 h-4" />
        )}
        {busy === 'demo' ? 'Signing in…' : 'One-Click Demo Login'}
      </button>

      <div className="flex items-center gap-3 mb-6">
        <div className="h-px flex-1 bg-neutral-800" />
        <span className="text-xs text-neutral-500 uppercase tracking-wider">or</span>
        <div className="h-px flex-1 bg-neutral-800" />
      </div>

      <form onSubmit={submit} className="space-y-4">
        {error && <ErrorBanner message={error} />}
        <div>
          <label className="block text-xs font-medium text-neutral-400 mb-1.5">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-400 mb-1.5">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className={inputClass}
          />
        </div>
        <button
          type="submit"
          disabled={busy !== null}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-neutral-100 hover:bg-white disabled:opacity-60 px-4 py-3 text-sm font-semibold text-neutral-900 transition"
        >
          {busy === 'form' ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
          {busy === 'form' ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </AuthLayout>
  );
}
