# PennyWise API Testing Guide (Phases 2–4)

Use this guide alongside [postman-collection.json](postman-collection.json) or `curl` to verify authentication, transaction CRUD, search/filtering/pagination, budget calculations, and cross-user isolation.

---

## 1. Automated Test Suites

Run all six built-in Node test suites (`api.test.js`, `auth.test.js`, `transactions.test.js`, `budgets.test.js`, `analytics.test.js`, `reports.test.js`):

```bash
npm run test:server
```

---

## 2. Transaction & Budget CRUD Verification (`curl`)

Obtain `$TOKEN` from `POST /api/auth/login` first.

### A. Create Income & Expense Transactions (`201 Created`)
```bash
curl -i -X POST http://localhost:5000/api/transactions \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Monthly Salary","amount":4500,"type":"income","category":"Salary","date":"2026-12-01"}'

curl -i -X POST http://localhost:5000/api/transactions \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Grocery Market","amount":850,"type":"expense","category":"Food","date":"2026-12-10","description":"Weekly groceries"}'
```

### B. Search, Filter & Paginate (`200 OK`)
```bash
curl -i "http://localhost:5000/api/transactions?search=grocery&category=Food&type=expense&minAmount=100&maxAmount=1000&sortOrder=desc&page=1&limit=10" \
  -H "Authorization: Bearer $TOKEN"
```

### C. Update & Delete (`200 OK`)
```bash
curl -i -X PUT http://localhost:5000/api/transactions/<TRANSACTION_ID> \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"amount":920,"title":"Updated Grocery Market"}'

curl -i -X DELETE http://localhost:5000/api/transactions/<TRANSACTION_ID> \
  -H "Authorization: Bearer $TOKEN"
```

### D. Budget Creation, Calculation & Duplicate Protection
```bash
# Create budget (201) -> repeats return 409 Conflict
curl -i -X POST http://localhost:5000/api/budgets \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"month":12,"year":2026,"monthlyLimit":1000}'

# Retrieve monthly summary (200) -> calculates totalExpenses, remainingBudget, percentage, status
curl -i http://localhost:5000/api/budgets/12/2026 \
  -H "Authorization: Bearer $TOKEN"
```

### E. Restart Persistence Verification
1. Create a transaction and a monthly budget while `npm run dev:server` is running.
2. Stop the server (`Ctrl+C`) and restart `npm run dev:server`.
3. Re-query `GET /api/transactions` and `GET /api/budgets/12/2026` with `$TOKEN` and confirm MongoDB Atlas returns the persisted records.

---

## 3. Analytics, Reports & CSV Export Verification (`curl`)

### A. Dashboard Analytics (`200 OK`)
```bash
curl -i "http://localhost:5000/api/analytics/dashboard?month=12&year=2026" \
  -H "Authorization: Bearer $TOKEN"
```

### B. Monthly & Category Reports (`200 OK`)
```bash
curl -i "http://localhost:5000/api/reports/monthly?month=12&year=2026" \
  -H "Authorization: Bearer $TOKEN"

curl -i "http://localhost:5000/api/reports/category?month=12&year=2026" \
  -H "Authorization: Bearer $TOKEN"
```

### C. CSV Export & Formula Injection Safety (`200 OK`)
```bash
curl -i "http://localhost:5000/api/reports/export?month=12&year=2026" \
  -H "Authorization: Bearer $TOKEN"
```
Verify `Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="pennywise-transactions-2026-12.csv"`, and that any cell starting with `=`, `+`, `-`, or `@` is neutralized with a leading `'`.
