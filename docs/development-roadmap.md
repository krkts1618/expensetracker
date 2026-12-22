# PennyWise Six-Phase Development Roadmap

This roadmap tracks the end-to-end delivery of PennyWise from frontend architectural foundation to production-ready MERN deployment.

---

## Phase 1 — Foundation, Architecture & Frontend UI
**Status:** Completed

**Deliverables:**
- Monorepo setup (`client/`, `server/`, `docs/`) with root `concurrently` scripts and `.gitignore`
- **Midnight Finance** visual design system (`tokens.css` + Tailwind theme extension)
- Responsive application shell (`Sidebar`, mobile drawer, `Header`, `PageHeader`, `AppLayout`)
- Complete set of reusable UI primitives (`Button`, `Badge`, `Modal`, `SearchInput`, `FilterDropdown`, `EmptyState`, `LoadingState`, `ProgressBar`, `StatTrend`, `ErrorBoundary`)
- All five application views (`/dashboard`, `/transactions`, `/budgets`, `/reports`, `/settings`) plus `/404` fallback
- Client-side form validation (`TransactionForm`, `BudgetForm`) without fake persistence or fabricated user statistics
- Recharts analytics foundation using explicitly labeled sample data
- Axios client scaffold (`apiClient.js`) and project documentation

---

## Phase 2 — Backend Core & MongoDB Atlas Foundation
**Status:** Completed

**Deliverables:**
- Express application (`server/app.js`) with Helmet, `CLIENT_URL` CORS policy, Morgan logging, `100kb` JSON body limits, and `express-rate-limit`
- MongoDB Atlas connection & graceful shutdown (`server/config/db.js`, `server/config/env.js`, `server/server.js`)
- Mongoose models & multi-user indexes (`User`, `Transaction`, `Budget`)
- `express-validator` request validation, `404` handler, and centralized error middleware (`CastError`, `ValidationError`, duplicate `11000`, malformed JSON, safe production error messages)
- `/api/health` diagnostic endpoint and route foundations
- Frontend `VITE_API_BASE_URL` Axios alignment, Node test suite (`server/tests/api.test.js`), Postman collection, and API testing guide

---

## Phase 3 — Authentication, Authorization & Security
**Status:** Completed

**Deliverables:**
- `bcrypt` password hashing (`BCRYPT_ROUNDS`) and `jsonwebtoken` Bearer tokens (`JWT_SECRET`, `JWT_EXPIRES_IN=1h`, `sub: userId`)
- `/api/auth/register`, `/api/auth/login` (strict auth rate limiting & generic credential errors), `/api/auth/logout`, `/api/auth/me`, and protected `/api/users/profile`
- Reusable JWT middleware (`server/middleware/authMiddleware.js`) and user data isolation helpers (`server/utils/ownership.js`)
- Frontend `AuthContext`, `sessionStorage` token helper, Axios Bearer + `401` interceptor, `ProtectedRoute` / `PublicRoute`, Midnight Finance `LoginPage` & `RegisterPage`, and authenticated `Header` / `SettingsPage` integration
- Automated auth tests (`server/tests/auth.test.js`) and updated documentation

---

## Phase 4 — Transactions & Budgets End-to-End CRUD
**Status:** Completed

**Deliverables:**
- Authenticated, user-scoped Transaction CRUD (`/api/transactions/*`) with title search, category/type/date-range/min-max-amount filters, date sorting, and bounded pagination (`max 50`)
- Centralized predefined income and expense category validation across backend and frontend
- Authenticated Monthly Budget CRUD (`/api/budgets/*`) enforcing unique `(userId, month, year)` caps and concurrent duplicate `11000` handling
- Database-driven monthly expense aggregation (income excluded), precision currency rounding, remaining budget, and Healthy (`<80%`), Warning (`80%-99.99%`), and Exceeded (`>=100%`) states
- Live API integration on `TransactionsPage` and `BudgetsPage` with Add/Edit/Delete dialogs, loading, empty, error, and post-API success states
- Comprehensive Phase 4 test suites (`server/tests/transactions.test.js`, `server/tests/budgets.test.js`) and updated API docs

---

## Phase 5 — Financial Analytics, Reports & CSV Export *(Current)*
**Status:** Implemented

**Deliverables:**
- `GET /api/analytics/dashboard` using indexed `$facet` MongoDB aggregations (`monthlyTotals`, `categoryBreakdown`, 6-month UTC `monthlyTrend` across year boundaries), monthly budget summary, highest spending category, and 5 latest transactions
- `GET /api/reports/monthly`, `GET /api/reports/category`, and `GET /api/reports/export` (RFC-4180 CSV escaping + spreadsheet formula-injection neutralization)
- Reusable Midnight Finance analytics components (`FinancialSummaryCard`, `IncomeExpenseChart`, `CategoryPieChart`, `MonthlyTrendChart`, `BudgetUsageCard`, `CategoryBreakdown`, `RecentTransactions`, `ReportSummary`)
- Connected `DashboardPage` and `ReportsPage` with INR (`₹`) default formatting, loading skeletons, empty states, error states with retry, and real browser CSV download
- Automated test coverage in `server/tests/analytics.test.js` and `server/tests/reports.test.js`

---

## Phase 6 — Testing, Hardening & Deployment Readiness
**Status:** Planned

**Objectives:**
- Add unit and integration tests for validators, API controllers, and critical React flows
- Perform responsive, keyboard-navigation, and WCAG contrast verification across viewports (320px to 1440px)
- Configure production environment checklists, rate limiting, and build optimization
- Prepare deployment documentation and CI checks
