# Finserv Frontend (`Finance-Tracker-Application`)

React 19 + TypeScript + Redux Toolkit + Tailwind CSS v4 + Vite frontend for **Finserv**, integrated directly with the `Finserv-backend` Express/PostgreSQL API.

---

## Architecture & Key Modules

```text
src/
├── app/
│   ├── store.ts                   # Redux Toolkit store (auth + ui)
│   ├── hooks.ts                   # Typed useAppDispatch / useAppSelector
│   └── providers.tsx              # ThemeController, AuthSessionHydrator, ToastContainer
├── components/
│   ├── dashboard/                 # SummaryCard, ChartPanel, CurrencySelector
│   ├── layout/                    # MainLayout, Sidebar, MobileDrawer
│   └── ui/                        # FinanceLoader, ToastContainer, ConsentModal, PageHeader, StatCard
├── contexts/                      # Display currency conversion context (base INR)
├── features/
│   ├── auth/                      # authSlice + AuthPages (login/register)
│   ├── dashboard/                 # DashboardPage (real-time KPIs, charts, goals)
│   ├── earnings/                  # EarningsPage, EarningDetailPage, modals & utils
│   ├── expenses/                  # ExpensesPage, ExpenseDetailPage, modals & utils
│   ├── investments/               # InvestmentsPage, InvestmentDetailPage, XIRR & contributions
│   ├── loans/                     # LoansPage, LoanDetailPage, RBI consent & EMI schedule
│   ├── profile/                   # ProfilePage (account details & theme selector)
│   └── ui/                        # uiSlice (sidebar, theme, toast notifications)
├── hooks/
│   └── useApi.ts                  # AbortSignal-aware async request hook
├── services/
│   ├── apiClient.ts               # Axios instance, Bearer auth & single-flight 401 refresh queue
│   ├── apiError.ts                # Typed ApiError normalization & cancellation detection
│   ├── authApi.ts                 # /auth/login, /auth/register, /auth/logout
│   ├── profileApi.ts              # /profile
│   ├── dashboardApi.ts            # /dashboard, /dashboard/goals
│   ├── investmentsApi.ts          # /investments, contributions, refresh-prices
│   ├── earningsApi.ts             # /earnings, /earning-types
│   ├── loansApi.ts                # /loans, payments, /loan-types
│   └── expensesApi.ts             # /expenses, /expense-categories
└── types/                         # Shared TypeScript domain contracts
```

---

## Environment Configuration

Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

```env
# Local dev (proxied via vite.config.ts)
VITE_API_BASE_URL=/api
VITE_API_PROXY_TARGET=http://localhost:4000

# Production (Vercel Environment Variable)
# VITE_API_BASE_URL=https://your-deployed-backend.com/api
```

- During `npm run dev`, Vite proxies `/api/*` requests to `VITE_API_PROXY_TARGET` (and uses `VITE_LOCAL_API_BASE_URL` if set).
- In production on Vercel, [vercel.json](vercel.json) rewrites SPA routes to `/index.html`, and `apiClient.ts` resolves `VITE_API_BASE_URL` (automatically appending `/api` if an origin-only URL is provided).
- `apiClient.ts` attaches JWT `Authorization: Bearer <accessToken>` headers automatically and coordinates a single-flight `/api/auth/refresh` queue on `401` responses.

---

## Scripts

```bash
npm install      # Install dependencies
npm run dev      # Start Vite dev server on http://localhost:5173
npm run lint     # Run oxlint checks
npm run build    # Type-check (tsc -b) and build production bundle
npm run preview  # Preview production build
```
