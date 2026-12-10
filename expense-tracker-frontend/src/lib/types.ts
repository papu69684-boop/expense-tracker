export type Period = 'all' | 'daily' | 'weekly' | 'monthly' | 'yearly';
export type Category = 'Clothes' | 'Food' | 'Travel' | 'Medical' | 'Others';
export type PaymentMode = 'UPI' | 'Cash' | 'Card';

export const CATEGORIES: Category[] = ['Clothes', 'Food', 'Travel', 'Medical', 'Others'];
export const PAYMENT_MODES: PaymentMode[] = ['UPI', 'Cash', 'Card'];
export const PERIODS: { value: Period; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

export type Expense = {
  id: number | string;
  amount: number;
  category: Category | string;
  payment_mode: PaymentMode | string;
  note?: string | null;
  expense_date: string;
};

export type Budget = {
  category: Category | string;
  spent: number;
  limit: number;
  percent: number;
  alert: 'ok' | 'warning' | 'exceeded';
};

export type Summary = {
  totals: { daily: number; weekly: number; monthly: number; yearly: number };
  budgets?: Budget[];
};

export type AuthResponse = {
  access_token: string;
  token_type?: string;
  user?: { name?: string; email?: string };
};
