# Project memory

## Product intent & audience

- Smart Expense & UPI Tracker: personal finance frontend for tracking expenses by category, payment mode, and time period, with soft monthly budgets.
- Built strictly against a custom FastAPI REST backend at `http://127.0.0.1:8000` — no Supabase, no localStorage-mock DB.
- Auth: JWT access_token stored in localStorage, sent as `Authorization: Bearer <token>` on protected routes.

## Brand personality & voice

- Modern fintech feel: clean, data-focused, friendly. INR (₹) formatting throughout.

## Visual design & UX direction

- Dark theme with blue accent color; split-screen card layouts for auth and dashboard sections.
- Lucide icons; Tailwind utility styling; React hooks.
- Dashboard: top bar (user name, avatar, logout), 4 summary cards (daily/weekly/monthly/yearly), period tabs (all/daily/weekly/monthly/yearly) + category filter (All, Clothes, Food, Travel, Medical, Others), Add Expense form, budgets card, recent expenses table with hover-reveal delete buttons.
- Budget alerts: color-coded soft badges — blue/green (ok), amber (warning), red (exceeded); budgets are non-blocking.
- Error handling: friendly "cannot reach the server" messaging when backend is down; graceful handling of both plain-array and `{ expenses: [...] }` API responses.

## Decisions, constraints & rationale

- API client via fetch; endpoints: `POST /api/auth/login`, `POST /api/auth/demo` (no body, one-click demo login), `POST /api/auth/register`, `GET /api/summary` (totals + budgets array), `GET /api/expenses?period=&category=`, `POST /api/expenses`, `POST /api/budgets` (`{ category, monthly_limit }`), `DELETE /api/expenses/{id}`.
- Routes: `/login`, `/register`, `/dashboard` (protected).
- Shared types in a common module; AuthLayout is a shared default export used by both auth pages (resolved earlier export conflicts).
- Inline budget-limit editing; no blocking on exceeded budgets by design.

## Open questions & assumptions

- Assumed expenses endpoint may return either shape (array or wrapped object); confirm actual FastAPI contract.
- Backend must run locally at `127.0.0.1:8000` — CORS config on backend is assumed.
- Token refresh/expiration behavior not yet specified.