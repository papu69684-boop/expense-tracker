import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wallet, LogOut, Loader2, AlertCircle, CalendarDays, CalendarRange, Calendar,
  CalendarClock, Layers, Plus, Trash2, Receipt, PiggyBank, Check,
} from 'lucide-react';
import { api, clearToken, formatINR, formatDate } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import {
  CATEGORIES, PAYMENT_MODES, PERIODS,
  type Period, type Category, type PaymentMode, type Expense, type Summary, type Budget,
} from '@/lib/types';

const CATEGORY_COLORS: Record<string, string> = {
  Clothes: 'bg-pink-500/15 text-pink-300 border-pink-500/30',
  Food: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Travel: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  Medical: 'bg-red-500/15 text-red-300 border-red-500/30',
  Others: 'bg-neutral-500/15 text-neutral-300 border-neutral-500/30',
};

const PAYMENT_ICONS: Record<string, string> = { UPI: '₹', Cash: 'C', Card: 'K' };

function cardCls(extra = '') {
  return `rounded-2xl bg-neutral-900/70 border border-white/[0.06] backdrop-blur ${extra}`;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [summary, setSummary] = useState<Summary | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [period, setPeriod] = useState<Period>('all');
  const [category, setCategory] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [amount, setAmount] = useState('');
  const [expCategory, setExpCategory] = useState<Category>('Food');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [note, setNote] = useState('');
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');

  const [budgetEdits, setBudgetEdits] = useState<Record<string, string>>({});
  const [budgetSaving, setBudgetSaving] = useState<string | null>(null);
  const [budgetMsg, setBudgetMsg] = useState<{ cat: string; ok: boolean; text: string } | null>(null);

  const logout = () => {
    clearToken();
    navigate('/login');
  };

  const loadSummary = useCallback(async () => {
    const data = await api<Summary>('/api/summary');
    setSummary(data);
  }, []);

  const loadExpenses = useCallback(async () => {
    const params = new URLSearchParams({ period, category });
    const data = await api<Expense[] | { expenses: Expense[] }>(`/api/expenses?${params.toString()}`);
    setExpenses(Array.isArray(data) ? data : data.expenses ?? []);
  }, [period, category]);

  const refreshAll = useCallback(async () => {
    setError('');
    try {
      await Promise.all([loadSummary(), loadExpenses()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [loadSummary, loadExpenses]);

  useEffect(() => {
    setLoading(true);
    refreshAll();
  }, [refreshAll]);

  const addExpense = async (e: FormEvent) => {
    e.preventDefault();
    setAddError('');
    setAdding(true);
    try {
      await api('/api/expenses', {
        method: 'POST',
        body: {
          amount: Number(amount),
          category: expCategory,
          payment_mode: paymentMode,
          note: note || null,
          expense_date: expenseDate,
        },
      });
      setAmount('');
      setNote('');
      setAdding(false);
      await refreshAll();
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Failed to add expense');
      setAdding(false);
    }
  };

  const deleteExpense = async (id: number | string) => {
    setExpenses((prev) => prev.filter((x) => x.id !== id));
    try {
      await api(`/api/expenses/${id}`, { method: 'DELETE' });
      await loadSummary().catch(() => {});
    } catch {
      await refreshAll();
    }
  };

  const saveBudget = async (cat: string) => {
    const value = budgetEdits[cat];
    if (!value || value.trim() === '') return;
    setBudgetSaving(cat);
    setBudgetMsg(null);
    try {
      await api('/api/budgets', {
        method: 'POST',
        body: { category: cat, monthly_limit: Number(value) },
      });
      setBudgetEdits((prev) => ({ ...prev, [cat]: '' }));
      setBudgetMsg({ cat, ok: true, text: 'Budget updated' });
      await loadSummary();
    } catch (err) {
      setBudgetMsg({ cat, ok: false, text: err instanceof Error ? err.message : 'Failed to update' });
    } finally {
      setBudgetSaving(null);
    }
  };

  const totals = summary?.totals;
  const cards = [
    { key: 'daily', label: 'Today', icon: CalendarDays, value: totals?.daily },
    { key: 'weekly', label: 'This week', icon: CalendarRange, value: totals?.weekly },
    { key: 'monthly', label: 'This month', icon: Calendar, value: totals?.monthly },
    { key: 'yearly', label: 'This year', icon: CalendarClock, value: totals?.yearly },
  ];

  const budgets: Budget[] = summary?.budgets ?? [];

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      <div className="absolute inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.15),transparent_65%)] pointer-events-none" />

      <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-neutral-950/80 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/25">
              <Wallet className="w-4.5 h-4.5 text-white" />
            </div>
            <span className="font-semibold tracking-tight hidden sm:block">SpendWise</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-medium leading-tight">{user?.name ?? 'User'}</p>
              <p className="text-xs text-neutral-500 leading-tight">{user?.email}</p>
            </div>
            <div className="w-9 h-9 rounded-full bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-sm font-semibold text-blue-300">
              {(user?.name ?? 'U').charAt(0).toUpperCase()}
            </div>
            <button
              onClick={logout}
              className="flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 hover:bg-neutral-800 px-3 py-2 text-sm text-neutral-300 transition"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-neutral-400 mt-1">Your spending at a glance.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {cards.map(({ key, label, icon: Icon, value }) => (
            <div key={key} className={cardCls('p-5 relative overflow-hidden group hover:border-blue-500/30 transition')}>
              <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-blue-600/5 group-hover:bg-blue-600/10 transition" />
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-neutral-400 uppercase tracking-wider">{label}</p>
                <Icon className="w-4 h-4 text-blue-400" />
              </div>
              {loading ? (
                <div className="mt-3 h-8 w-28 rounded bg-neutral-800 animate-pulse" />
              ) : (
                <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">
                  {formatINR(value ?? 0)}
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className={cardCls()}>
              <div className="p-5 border-b border-white/[0.06] flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                <div className="flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-blue-400" />
                  <h2 className="font-medium">Expenses</h2>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="flex rounded-lg bg-neutral-900 border border-neutral-800 p-0.5 overflow-x-auto">
                    {PERIODS.map((p) => (
                      <button
                        key={p.value}
                        onClick={() => setPeriod(p.value)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition ${
                          period === p.value
                            ? 'bg-blue-600 text-white shadow shadow-blue-600/30'
                            : 'text-neutral-400 hover:text-neutral-200'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="rounded-lg bg-neutral-900 border border-neutral-800 px-3 py-1.5 text-xs text-neutral-300 focus:outline-none focus:border-blue-500"
                  >
                    <option value="All">All categories</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="divide-y divide-white/[0.04]">
                {loading ? (
                  <div className="p-5 space-y-3">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="h-12 rounded-lg bg-neutral-800/60 animate-pulse" />
                    ))}
                  </div>
                ) : expenses.length === 0 ? (
                  <div className="p-10 text-center text-sm text-neutral-500">
                    No expenses found for this filter. Add one to get started.
                  </div>
                ) : (
                  expenses.map((x) => (
                    <div key={x.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-white/[0.02] transition group">
                      <div className="w-9 h-9 rounded-lg bg-neutral-800 border border-neutral-700 flex items-center justify-center text-xs font-bold text-neutral-300 shrink-0">
                        {PAYMENT_ICONS[x.payment_mode] ?? '·'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                              CATEGORY_COLORS[x.category] ?? CATEGORY_COLORS.Others
                            }`}
                          >
                            {x.category}
                          </span>
                          <span className="text-[11px] text-neutral-500">{x.payment_mode}</span>
                        </div>
                        <p className="text-sm text-neutral-400 truncate mt-0.5">
                          {x.note || 'No note'} · {formatDate(x.expense_date)}
                        </p>
                      </div>
                      <p className="font-semibold tabular-nums shrink-0">{formatINR(Number(x.amount))}</p>
                      <button
                        onClick={() => deleteExpense(x.id)}
                        title="Delete expense"
                        className="rounded-lg p-2 text-neutral-500 hover:text-red-400 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className={cardCls('p-5')}>
              <div className="flex items-center gap-2 mb-4">
                <Plus className="w-4 h-4 text-blue-400" />
                <h2 className="font-medium">Add Expense</h2>
              </div>
              {addError && <div className="mb-4"><ErrorInline message={addError} /></div>}
              <form onSubmit={addExpense} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1.5">Amount (₹)</label>
                  <input
                    type="number" required min="0.01" step="0.01" value={amount}
                    onChange={(e) => setAmount(e.target.value)} placeholder="0.00"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1.5">Date</label>
                  <input
                    type="date" required value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className={`${inputCls} [color-scheme:dark]`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1.5">Category</label>
                  <select value={expCategory} onChange={(e) => setExpCategory(e.target.value as Category)} className={inputCls}>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1.5">Payment mode</label>
                  <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value as PaymentMode)} className={inputCls}>
                    {PAYMENT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-neutral-400 mb-1.5">Note</label>
                  <input
                    type="text" value={note} onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g. Lunch with team" className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="submit" disabled={adding}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition"
                  >
                    {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    {adding ? 'Adding…' : 'Add expense'}
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div className={cardCls('p-5 h-fit')}>
            <div className="flex items-center gap-2 mb-1">
              <PiggyBank className="w-4 h-4 text-blue-400" />
              <h2 className="font-medium">Monthly Budgets</h2>
            </div>
            <p className="text-xs text-neutral-500 mb-4">Set a limit per category. Alerts are soft and never block you.</p>

            {loading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-20 rounded-lg bg-neutral-800/60 animate-pulse" />
                ))}
              </div>
            ) : budgets.length === 0 ? (
              <p className="text-sm text-neutral-500">No budgets yet. Set a limit below to start tracking.</p>
            ) : (
              <div className="space-y-4">
                {budgets.map((b) => {
                  const bar = b.alert === 'exceeded'
                    ? 'bg-red-500'
                    : b.alert === 'warning'
                      ? 'bg-amber-400'
                      : 'bg-blue-500';
                  const pct = Math.min(100, Math.max(0, b.percent ?? 0));
                  return (
                    <div key={b.category} className="rounded-xl border border-white/[0.06] bg-neutral-900/60 p-4">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-sm font-medium">{b.category}</span>
                        {b.alert === 'exceeded' ? (
                          <span className="rounded-full bg-red-500/15 border border-red-500/40 text-red-300 px-2 py-0.5 text-[11px] font-medium">
                            Over budget
                          </span>
                        ) : b.alert === 'warning' ? (
                          <span className="rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 px-2 py-0.5 text-[11px] font-medium">
                            Close to limit
                          </span>
                        ) : (
                          <span className="rounded-full bg-blue-500/15 border border-blue-500/30 text-blue-300 px-2 py-0.5 text-[11px] font-medium">
                            On track
                          </span>
                        )}
                      </div>
                      <div className="flex items-baseline justify-between text-xs text-neutral-400 mb-2">
                        <span>Spent {formatINR(b.spent ?? 0)}</span>
                        <span>Limit {formatINR(b.limit ?? 0)}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-neutral-800 overflow-hidden">
                        <div className={`h-full rounded-full transition-all duration-500 ${bar}`} style={{ width: `${pct}%` }} />
                      </div>
                      <div className="mt-3 flex gap-2">
                        <input
                          type="number" min="0" step="1"
                          value={budgetEdits[b.category] ?? ''}
                          onChange={(e) => setBudgetEdits((prev) => ({ ...prev, [b.category]: e.target.value }))}
                          placeholder="New monthly limit"
                          className="flex-1 rounded-lg bg-neutral-900 border border-neutral-800 px-3 py-1.5 text-xs placeholder:text-neutral-500 focus:outline-none focus:border-blue-500"
                        />
                        <button
                          onClick={() => saveBudget(b.category as string)}
                          disabled={budgetSaving === b.category || !budgetEdits[b.category]}
                          className="flex items-center gap-1 rounded-lg border border-blue-500/40 bg-blue-600/15 hover:bg-blue-600/25 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-blue-300 transition"
                        >
                          {budgetSaving === b.category ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Check className="w-3 h-3" />
                          )}
                          Save
                        </button>
                      </div>
                      {budgetMsg && budgetMsg.cat === b.category && (
                        <p className={`mt-2 text-[11px] ${budgetMsg.ok ? 'text-emerald-400' : 'text-red-400'}`}>
                          {budgetMsg.text}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function ErrorInline({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

const inputCls =
  'w-full rounded-lg bg-neutral-900 border border-neutral-800 px-3.5 py-2.5 text-sm placeholder:text-neutral-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition';
