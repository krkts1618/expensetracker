# PennyWise — Smart Personal Finance & Expense Tracker

PennyWise is a personal finance management application designed to help individuals track income, categorize expenses, monitor monthly budgets, and analyze spending trends through a modern **Midnight Finance** fintech interface.

> **Current Phase:** **Phase 5 — Dashboard Analytics, Reports & CSV Export**
> Database-driven financial analytics (`$facet` MongoDB aggregations), interactive Recharts visualizations, monthly & category reports, INR (₹) default currency formatting, and formula-injection-safe CSV statement exports are implemented.

---

## Technology Stack

### Frontend
- **React 18** (Functional components & Hooks, JavaScript)
- **Vite** (Development server & production bundler)
- **Tailwind CSS** (Utility-first styling backed by Midnight Finance CSS design tokens)
- **React Router DOM** (`ProtectedRoute` & `PublicRoute` guards)
- **React Context API** (`AuthContext` & `UIContext`)
- **Axios** (Centralized API client with `Authorization: Bearer <token>` and `401` session clearing)
- **Lucide React** & **Recharts**

### Backend
- **Node.js** & **Express.js** (ES modules)
- **MongoDB Atlas** & **Mongoose**
- **bcrypt** (Configurable salted password hashing)
- **jsonwebtoken** (Signed Bearer JWT access tokens)
- **Security & Validation:** `helmet`, `cors`, `express-rate-limit`, `express-validator`, `morgan`, `dotenv`

---

## Authentication Architecture (Phase 3)

### Registration Workflow (`POST /api/auth/register`)
1. Client validates `name`, `email`, `password` (minimum 8 chars with uppercase, lowercase, number, and symbol), and matching `confirmPassword`.
2. Server validates inputs via `express-validator` (`validators/authValidator.js`), normalizes `email` (trimmed + lowercased), and rejects duplicate accounts (`409 Conflict`).
3. Password is hashed with `bcrypt` using `BCRYPT_ROUNDS` (default `12`). `confirmPassword` is never stored, and `password` is excluded from default Mongoose queries (`select: false`) and stripped in `toJSON` / `toSafeUser()`.
4. Server persists the user in MongoDB, issues a signed JWT whose `sub` claim contains the user ID (no password or PII in the JWT payload), and returns the token + safe user object.

### Login Workflow (`POST /api/auth/login`)
1. Rate-limited by `createAuthRateLimiter` (`AUTH_RATE_LIMIT_MAX`, default `10` requests per 15-minute window per IP).
2. Server queries `User.findOne({ email }).select('+password')` and verifies credentials with `bcrypt.compare`.
3. Invalid email or wrong password both return an identical generic `401 Unauthorized` (`"Invalid email or password."`) without revealing whether an email is registered.
4. On success, server signs a short-lived JWT (`JWT_EXPIRES_IN=1h`) with `subject: user._id`.

### Token Storage, Refresh Persistence & Stateless Logout
- **Frontend Token Storage:** Access tokens are stored in **`sessionStorage`** (never `localStorage`, URLs, or logs) via `client/src/utils/authStorage.js`.
  - **XSS Limitation:** Storing tokens in `sessionStorage` scopes persistence to the active browser tab session rather than permanent disk storage, **but JavaScript running in the same origin can still read `sessionStorage` if an XSS flaw occurs**. PennyWise mitigates this with strict React escaping, Helmet security headers, short `1h` token expiration, and input validation.
- **Session Persistence on Refresh:** On app boot, `AuthContext` checks `sessionStorage` and issues a single deduplicated `GET /api/auth/me` request to verify the token and load the user before protected routes render.
- **Stateless Logout (`POST /api/auth/logout`):** Clicking Sign Out clears the token from `sessionStorage`, resets `AuthContext`, and redirects to `/login`. Because access tokens are stateless, client deletion **does not revoke a previously copied JWT before its natural expiration**.

### JWT Verification & User Data Isolation
- Protected routes run `createAuthMiddleware` (`server/middleware/authMiddleware.js`), which verifies the `Authorization: Bearer <token>` signature/expiration, confirms the user ID in `decoded.sub` still exists in MongoDB, and attaches `req.user`.
- Invalid, missing, expired, or deleted-user tokens are rejected with `401 Unauthorized`.
- `server/utils/ownership.js` (`buildUserScopedFilter`, `findOwnedResource`, `assertResourceOwnership`) ensures future Phase 4 transaction and budget queries derive `userId` strictly from `req.user.id` and never trust client-supplied `userId` fields.

### Protected & Public Route Behavior
- **`PublicRoute` (`/login`, `/register`):** Renders login/registration when signed out; redirects signed-in users to `/dashboard`.
- **`ProtectedRoute` (`/dashboard`, `/transactions`, `/budgets`, `/reports`, `/settings`):** Shows a loading spinner while `AuthContext` verifies `/api/auth/me`; redirects unauthenticated users to `/login`; renders private pages inside `AppLayout` only when authenticated.

---

## Project Structure

```text
pennywise/
  client/
    src/
      components/       # common/, dashboard/, layout/ (Header shows initials & Sign Out)
      context/          # AuthContext.jsx & UIContext.jsx
      hooks/            # useAuth.js, useUI.js, useEscapeKey.js
      pages/            # LoginPage, RegisterPage, Dashboard, Transactions, Budgets, Reports, Settings, NotFound
      routes/           # AppRoutes.jsx, ProtectedRoute.jsx, PublicRoute.jsx
      services/         # apiClient.js (Bearer + 401 handler), authService.js, endpoints.js
      utils/            # authStorage.js (sessionStorage), formatters.js, validators.js
  server/
    config/             # env.js (JWT/bcrypt/Mongo validation), db.js
    controllers/        # authController, healthController, userController, transactionController, budgetController
    middleware/         # authMiddleware, rateLimiter, validateRequest, notFoundMiddleware, errorMiddleware
    models/             # User.js, Transaction.js, Budget.js
    routes/             # authRoutes, healthRoutes, userRoutes, transactionRoutes, budgetRoutes
    services/           # authService, userService, healthService, Phase 4 guards
    tests/              # api.test.js, auth.test.js
    utils/              # jwt.js, ownership.js, ApiError.js, apiResponse.js, asyncHandler.js, sanitizeLog.js
    validators/         # authValidator.js, transactionValidator.js, budgetValidator.js
    app.js
    server.js
  docs/
    api-testing-guide.md
    architecture.md
    development-roadmap.md
    postman-collection.json
```

---

## Installation & Environment Configuration

1. Install dependencies across root, client, and server:
   ```bash
   npm run install:all
   ```
2. Copy `.env.example` templates and set real local values (never commit `.env` files):
   ```bash
   cp client/.env.example client/.env
   cp server/.env.example server/.env
   ```

### Server (`server/.env.example`)
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_uri
JWT_SECRET=your_random_secret
CLIENT_URL=http://localhost:5173
JWT_EXPIRES_IN=1h
BCRYPT_ROUNDS=12
```

### Client (`client/.env.example`)
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## Development & Testing Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Runs Vite frontend and Express backend (`nodemon`) concurrently |
| `npm run dev:client` | Runs only the React + Vite frontend (`http://localhost:5173`) |
| `npm run dev:server` | Runs only the Express backend (`http://localhost:5000`) |
| `npm run test:server` | Runs backend automated tests (`server/tests/api.test.js` & `auth.test.js`) |
| `npm run lint` | Runs ESLint across `client/` |
| `npm run build` | Builds production frontend bundle into `client/dist/` |

### How to Test Authentication
- **Automated API & Auth Tests:** Run `npm run test:server` to verify registration, duplicate email rejection, password strength validation, bcrypt hashing, generic login errors, rate limiting, JWT expiration/tampering/deleted-user handling, and data isolation helpers.
- **Manual API & Browser Flow:** Follow [docs/api-testing-guide.md](docs/api-testing-guide.md) and [docs/postman-collection.json](docs/postman-collection.json).

---

## API Endpoint Reference (Phase 5)

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server & MongoDB health diagnostic (`200`) |
| `POST` | `/api/auth/register` | Public (Rate-limited) | Validate, hash password, create user, issue JWT (`201`) |
| `POST` | `/api/auth/login` | Public (Rate-limited) | Verify password via `bcrypt.compare`, issue JWT (`200`) |
| `POST` | `/api/auth/logout` | Public | Stateless logout acknowledgment (`200`) |
| `GET` | `/api/auth/me` | Bearer JWT | Load active user excluding password (`200`) |
| `GET` | `/api/users/profile` | Bearer JWT | Return authenticated user profile (`200`) |
| `POST` | `/api/transactions` | Bearer JWT | Create user-scoped income/expense transaction (`201`) |
| `GET` | `/api/transactions` | Bearer JWT | List user transactions with search, category, type, date, amount filters, sort & pagination (`200`) |
| `GET` | `/api/transactions/:id` | Bearer JWT | Retrieve single owned transaction (`200` / `404`) |
| `PUT` | `/api/transactions/:id` | Bearer JWT | Update owned transaction without changing ownership (`200` / `404`) |
| `DELETE` | `/api/transactions/:id` | Bearer JWT | Delete owned transaction (`200` / `404`) |
| `POST` | `/api/budgets` | Bearer JWT | Create unique monthly budget `(month, year)` and compute expense usage (`201` / `409`) |
| `GET` | `/api/budgets` | Bearer JWT | List user monthly budgets with database-calculated usage (`200`) |
| `GET` | `/api/budgets/:month/:year` | Bearer JWT | Get monthly budget and live expense summary (`200`) |
| `PUT` | `/api/budgets/:id` | Bearer JWT | Update owned monthly budget limit (`200` / `404` / `409`) |
| `DELETE` | `/api/budgets/:id` | Bearer JWT | Delete owned monthly budget (`200` / `404`) |
| `GET` | `/api/analytics/dashboard` | Bearer JWT | Dashboard summary, highest category, 5 recent transactions, category breakdown & 6-month trend (`200`) |
| `GET` | `/api/reports/monthly` | Bearer JWT | Monthly financial report summary, trend & category breakdown (`200`) |
| `GET` | `/api/reports/category` | Bearer JWT | Sorted category expense breakdown with amounts and percentages (`200`) |
| `GET` | `/api/reports/export` | Bearer JWT | Downloadable CSV export with RFC-4180 escaping and formula-injection protection (`200`) |

### Timezone & Currency Precision Strategy
- **UTC Calendar Months:** All transaction dates from HTML `<input type="date">` normalize to `YYYY-MM-DDT00:00:00.000Z`. Monthly filters and MongoDB `$year`/`$month` aggregations evaluate strictly in UTC to eliminate local-offset drift across month and year boundaries.
- **Currency Formatting & Rounding:** Default display currency is **INR (`₹`)** formatted via `Intl.NumberFormat('en-IN')`, with 2-decimal precision rounding (`roundCurrency`) on backend calculations.

---

## Upcoming Development Phases

See [docs/development-roadmap.md](docs/development-roadmap.md) for the full 6-phase plan:
1. Phase 1 — Foundation, Architecture & Frontend UI *(Completed)*
2. Phase 2 — Backend Core & MongoDB Atlas Foundation *(Completed)*
3. Phase 3 — Authentication, Authorization & Security *(Completed)*
4. Phase 4 — Transactions & Budgets End-to-End CRUD Integration *(Completed)*
5. **Phase 5 — Financial Analytics, Reports & CSV Export *(Current)***
6. Phase 6 — Testing, Hardening & Deployment Readiness
"# expense" 
"# expensetracker" 
