# PennyWise System Architecture

## 1. Architectural Overview

PennyWise is structured as a decoupled **MERN monorepo** (`client/` + `server/`) designed to evolve cleanly across six incremental delivery phases.

- **`client/` (React + Vite):** SPA styled with Tailwind CSS and Midnight Finance tokens, protected by React Router route guards (`ProtectedRoute` / `PublicRoute`), authenticated via `AuthContext`, and connected through a single Axios instance (`apiClient.js`).
- **`server/` (Node.js + Express + MongoDB Atlas):** Layered REST API (`routes -> middleware -> controllers -> services -> models`) protected by `helmet`, `cors`, rate limiting, `express-validator`, `bcrypt` hashing, and Bearer JWT authentication.

```mermaid
flowchart LR
  User["Browser Client (React + Vite)"] -->|"HTTPS + Bearer JWT via Axios"| API["Express API Gateway"]
  API -->|"Auth & Validation Middleware"| Controllers["Controllers"]
  Controllers --> Services["Domain Services"]
  Services --> Models["Mongoose Models"]
  Models --> DB["MongoDB Atlas"]
```

---

## 2. Authentication & Session Flow (Phase 3)

```mermaid
sequenceDiagram
  participant Browser as "React Client (sessionStorage)"
  participant Axios as "Axios apiClient"
  participant API as "Express Auth Middleware"
  participant DB as "MongoDB Atlas (Users)"

  Browser->>Axios: "POST /api/auth/login (email, password)"
  Axios->>API: "Forward credentials"
  API->>DB: "Find user by normalized email (+password)"
  DB-->>API: "User + bcrypt hash"
  API->>API: "Verify bcrypt.compare & sign JWT (sub=userId)"
  API-->>Browser: "200 OK { user, accessToken }"
  Browser->>Browser: "Store accessToken in sessionStorage & set AuthContext"

  Note over Browser,DB: "Page Refresh / Protected Request"
  Browser->>Axios: "GET /api/auth/me (Authorization: Bearer <token>)"
  Axios->>API: "Attach Bearer token from sessionStorage"
  API->>API: "Verify JWT signature, expiry, issuer, audience"
  API->>DB: "User.findById(decoded.sub) (excludes password)"
  DB-->>API: "Active safe user (or null -> 401)"
  API-->>Browser: "200 OK { user }"
```

### Key Auth & Security Design Choices
1. **Minimal JWT Payload:** Signed tokens contain only `sub` (`user._id`), `iat`, `exp`, `iss`, and `aud`. Passwords, emails, and PII are never placed inside the JWT payload.
2. **Token Storage (`sessionStorage`):** Chosen over `localStorage` so tokens clear automatically when the tab/browser session ends. As documented in `README.md`, `sessionStorage` remains accessible to same-origin scripts under XSS; mitigation relies on React's default escaping, Helmet headers, short `1h` expiry, and strict validation.
3. **Stateless Logout:** `POST /api/auth/logout` clears frontend `sessionStorage` and `AuthContext`. The backend explicitly communicates that stateless JWTs cannot be server-side revoked before expiration without introducing a token denylist or refresh-token rotation store.
4. **Refresh Deduplication:** `AuthContext` deduplicates concurrent `/api/auth/me` verification requests during React `StrictMode` initialization and blocks private pages behind `ProtectedRoute` loading screens until verified.

---

## 3. Frontend Architecture (`client/src/`)

| Layer | Modules | Responsibility |
| --- | --- | --- |
| `styles/` | `tokens.css`, `index.css` | Midnight Finance CSS variables & Tailwind utilities |
| `context/` | `AuthContext.jsx`, `UIContext.jsx` | Session state (`user`, `login`, `register`, `logout`) and UI state (`currency`, `selectedMonth`, `sidebarCollapsed`) |
| `services/` | `apiClient.js`, `authService.js`, `endpoints.js` | Single Axios instance injecting `Authorization: Bearer` tokens and clearing stale sessions on `401` |
| `routes/` | `AppRoutes.jsx`, `ProtectedRoute.jsx`, `PublicRoute.jsx` | Enforces auth boundaries between `/login`, `/register`, and protected workspace routes |
| `pages/` | `LoginPage`, `RegisterPage`, `DashboardPage`, `TransactionsPage`, `BudgetsPage`, `ReportsPage`, `SettingsPage`, `NotFoundPage` | Responsive Midnight Finance views |

---

## 4. Backend Architecture (`server/`)

| Directory / File | Responsibility |
| --- | --- |
| `config/env.js` | Validates `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `BCRYPT_ROUNDS`, `PORT`, and production `CLIENT_URL` |
| `config/db.js` | Mongoose Atlas connection, health state reporting, and graceful shutdown |
| `models/` | `User`, `Transaction`, and `Budget` schemas + `toJSON` password stripping |
| `validators/` | `express-validator` chains for auth (`authValidator.js`), transactions, and budgets |
| `middleware/` | `authMiddleware.js` (`requireAuth`, `requireMatchingUserParam`), `rateLimiter.js`, `validateRequest.js`, `notFoundMiddleware.js`, `errorMiddleware.js` |
| `routes/` | `/api/health`, `/api/auth/*`, `/api/users/*`, `/api/transactions/*`, `/api/budgets/*` |
| `controllers/` & `services/` | Clean separation of HTTP handlers from bcrypt/JWT auth logic and Phase 4 placeholders |
| `utils/` | `jwt.js`, `ownership.js` (`buildUserScopedFilter`, `findOwnedResource`, `assertResourceOwnership`), `ApiError.js`, `apiResponse.js`, `asyncHandler.js`, `sanitizeLog.js` |

---

## 5. Database Schema, Relationships & Index Strategy

```mermaid
erDiagram
  USER ||--o{ TRANSACTION : "owns"
  USER ||--o{ BUDGET : "defines"

  USER {
    ObjectId _id PK
    String name
    String email UK
    String password "bcrypt hash, select: false"
    Date createdAt
    Date updatedAt
  }

  TRANSACTION {
    ObjectId _id PK
    ObjectId userId FK
    String title
    Number amount "positive"
    String type "income | expense"
    String category
    Date date
    String description
    Date createdAt
    Date updatedAt
  }

  BUDGET {
    ObjectId _id PK
    ObjectId userId FK
    Number month "1..12"
    Number year
    Number monthlyLimit "positive"
    Date createdAt
    Date updatedAt
  }
```

### Schema Index Strategy

| Collection | Index Definition | Options | Purpose |
| --- | --- | --- | --- |
| `users` | `{ email: 1 }` | `unique: true` | Prevents duplicate accounts and accelerates login lookups |
| `users` | `{ createdAt: -1 }` | — | Chronological sorting |
| `transactions` | `{ userId: 1 }` | — | User-scoped ledger isolation |
| `transactions` | `{ userId: 1, date: -1 }` | — | Fast monthly ledger sorting and date-range queries |
| `transactions` | `{ userId: 1, type: 1 }` | — | Income vs. expense filtering and aggregation |
| `transactions` | `{ userId: 1, category: 1 }` | — | Category breakdown queries |
| `budgets` | `{ userId: 1, month: 1, year: 1 }` | `unique: true` | Enforces one budget cap per user per month/year |

---

## 6. User Data Isolation & Phase 4 Business Logic

Every authenticated endpoint extracts identity exclusively from `req.user.id` populated by `requireAuth`:
1. `buildUserScopedFilter(req.user.id, extraFilter)` overwrites any client-supplied `userId`.
2. `findOwnedResource(Model, resourceId, req.user.id)` queries `{ _id: resourceId, userId }` and throws `404` when absent or owned by another user.
3. `assertResourceOwnership(resource, req.user.id)` / `requireMatchingUserParam()` return `403 Forbidden` when an authenticated user lacks permission for another user's resource.
4. **Transaction Search, Filtering & Bounded Pagination (`services/transactionService.js`):** Escapes regex characters before case-insensitive `title` search, enforces predefined income/expense category matching (`constants/categories.js`), applies combined date/amount ranges, and caps page size at `50` records per query.
5. **Database-Driven Budget Utilization (`services/budgetService.js` & `utils/currency.js`):** Aggregates only `type: 'expense'` transactions inside each UTC month boundary (`$gte` month start, `$lt` next month start), applies 2-decimal precision rounding (`roundCurrency`), and computes `Healthy (<80%)`, `Warning (80%-99.99%)`, and `Exceeded (>=100%)` states without modifying or including income records.
6. **Analytics Pipelines & CSV Export (`services/analyticsService.js`, `services/reportService.js`, `utils/csv.js`):**
   - `getUserPeriodAnalytics` executes a single indexed `$facet` MongoDB aggregation over the 6-month UTC window (`{ userId, date }`) alongside targeted budget and latest-5 queries—avoiding N+1 lookups or full-collection scans.
   - `buildTransactionsCsv` strips internal fields (`_id`, `userId`), formats UTC `YYYY-MM-DD` dates, applies RFC-4180 quote escaping, and prefixes leading formula characters (`=`, `+`, `-`, `@`, tab, CR) with `'` to protect against spreadsheet formula injection.
