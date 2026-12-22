import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import User from '../models/User.js';
import Budget from '../models/Budget.js';
import Transaction from '../models/Transaction.js';
import { calculateBudgetSummary, roundCurrency } from '../utils/currency.js';
import { signAccessToken } from '../utils/jwt.js';

const TEST_JWT_SECRET = 'phase4-budget-test-secret-key-32+chars!';

function requestHttp(baseUrl, path, { method = 'GET', headers = {}, body = undefined } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const payload = body !== undefined ? JSON.stringify(body) : null;

    const req = http.request(
      url,
      {
        method,
        headers: {
          ...(payload !== null ? { 'Content-Type': 'application/json' } : {}),
          ...headers,
        },
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          let json = null;
          try {
            json = JSON.parse(text);
          } catch {
            json = null;
          }
          resolve({ status: res.statusCode, text, json });
        });
      }
    );

    req.on('error', reject);
    if (payload !== null) req.write(payload);
    req.end();
  });
}

describe('Budget calculation & rounding business logic', () => {
  it('computes healthy, warning, exceeded, and unconfigured states accurately', () => {
    const unconfigured = calculateBudgetSummary({
      monthlyLimit: null,
      totalExpenses: 120.5,
      month: 12,
      year: 2026,
    });
    assert.equal(unconfigured.hasBudget, false);
    assert.equal(unconfigured.status, 'unconfigured');
    assert.equal(unconfigured.totalExpenses, 120.5);

    const healthy = calculateBudgetSummary({
      monthlyLimit: 1000,
      totalExpenses: 799.99,
      month: 12,
      year: 2026,
    });
    assert.equal(healthy.status, 'healthy');
    assert.equal(healthy.remainingBudget, 200.01);

    const warning = calculateBudgetSummary({
      monthlyLimit: 1000,
      totalExpenses: 800,
      month: 12,
      year: 2026,
    });
    assert.equal(warning.status, 'warning');
    assert.equal(warning.budgetUsagePercentage, 80);

    const upperWarning = calculateBudgetSummary({
      monthlyLimit: 1000,
      totalExpenses: 999.9,
      month: 12,
      year: 2026,
    });
    assert.equal(upperWarning.status, 'warning');

    const exactLimitExceeded = calculateBudgetSummary({
      monthlyLimit: 1000,
      totalExpenses: 1000,
      month: 12,
      year: 2026,
    });
    assert.equal(exactLimitExceeded.status, 'exceeded');
    assert.equal(exactLimitExceeded.remainingBudget, 0);

    const overLimit = calculateBudgetSummary({
      monthlyLimit: 500,
      totalExpenses: 625.35,
      month: 12,
      year: 2026,
    });
    assert.equal(overLimit.status, 'exceeded');
    assert.equal(overLimit.remainingBudget, -125.35);
    assert.equal(overLimit.budgetUsagePercentage, 125.07);
    assert.equal(roundCurrency(0.1 + 0.2), 0.3);
  });
});

describe('Phase 4 Budget CRUD, duplicate prevention, database aggregation & isolation', () => {
  let server;
  let baseUrl;
  let budgetStore;
  let txList;
  const userAId = new mongoose.Types.ObjectId().toString();
  const userBId = new mongoose.Types.ObjectId().toString();
  let tokenA;
  let tokenB;

  beforeEach(async (t) => {
    budgetStore = new Map();
    txList = [];

    t.mock.method(User, 'findById', async (id) => {
      if (String(id) === userAId) {
        return { _id: userAId, name: 'User A', email: 'a@example.com', createdAt: new Date(), updatedAt: new Date() };
      }
      if (String(id) === userBId) {
        return { _id: userBId, name: 'User B', email: 'b@example.com', createdAt: new Date(), updatedAt: new Date() };
      }
      return null;
    });

    t.mock.method(Budget, 'create', async (data) => {
      const dup = Array.from(budgetStore.values()).find(
        (b) => String(b.userId) === String(data.userId) && b.month === data.month && b.year === data.year
      );
      if (dup) {
        const err = new Error('Duplicate key');
        err.code = 11000;
        throw err;
      }
      const id = new mongoose.Types.ObjectId().toString();
      const now = new Date();
      const doc = {
        _id: id,
        ...data,
        createdAt: now,
        updatedAt: now,
        async save() {
          doc.updatedAt = new Date();
          budgetStore.set(id, doc);
          return doc;
        },
      };
      budgetStore.set(id, doc);
      return doc;
    });

    t.mock.method(Budget, 'findOne', async (filter) => {
      return (
        Array.from(budgetStore.values()).find((b) => {
          if (filter._id && String(b._id) !== String(filter._id)) return false;
          if (filter.userId && String(b.userId) !== String(filter.userId)) return false;
          if (filter.month !== undefined && b.month !== filter.month) return false;
          if (filter.year !== undefined && b.year !== filter.year) return false;
          return true;
        }) || null
      );
    });

    t.mock.method(Budget, 'find', (filter) => {
      const results = Array.from(budgetStore.values()).filter(
        (b) => String(b.userId) === String(filter.userId)
      );
      return {
        sort() {
          return Promise.resolve(results);
        },
      };
    });

    t.mock.method(Budget, 'findOneAndDelete', async (filter) => {
      const found = Array.from(budgetStore.values()).find(
        (b) => String(b._id) === String(filter._id) && String(b.userId) === String(filter.userId)
      );
      if (found) budgetStore.delete(String(found._id));
      return found || null;
    });

    // Mock Transaction.aggregate to simulate MongoDB expense-only monthly summation
    t.mock.method(Transaction, 'aggregate', async (pipeline) => {
      const match = pipeline[0].$match;
      const groupId = pipeline[1].$group._id;
      const filtered = txList.filter((tx) => {
        if (String(tx.userId) !== String(match.userId)) return false;
        if (match.type && tx.type !== match.type) return false;
        if (match.date) {
          const time = tx.date.getTime();
          if (match.date.$gte && time < match.date.$gte.getTime()) return false;
          if (match.date.$lt && time >= match.date.$lt.getTime()) return false;
        }
        return true;
      });

      if (groupId === null) {
        const sum = filtered.reduce((acc, tx) => acc + tx.amount, 0);
        return sum > 0 ? [{ _id: null, totalExpenses: sum }] : [];
      }

      const grouped = new Map();
      for (const tx of filtered) {
        const y = tx.date.getUTCFullYear();
        const m = tx.date.getUTCMonth() + 1;
        const key = `${y}-${m}`;
        grouped.set(key, (grouped.get(key) || 0) + tx.amount);
      }
      return Array.from(grouped.entries()).map(([key, totalExpenses]) => {
        const [y, m] = key.split('-').map(Number);
        return { _id: { year: y, month: m }, totalExpenses };
      });
    });

    const app = createApp({
      nodeEnv: 'test',
      isProduction: false,
      port: 0,
      mongodbUri: 'mongodb://localhost:27017/pennywise_test',
      clientUrls: ['http://localhost:5173'],
      jsonBodyLimit: '100kb',
      rateLimitWindowMs: 60000,
      rateLimitMax: 200,
      authRateLimitWindowMs: 60000,
      authRateLimitMax: 20,
      jwtSecret: TEST_JWT_SECRET,
      jwtExpiresIn: '1h',
      bcryptRounds: 4,
    });

    tokenA = signAccessToken({ userId: userAId, jwtSecret: TEST_JWT_SECRET });
    tokenB = signAccessToken({ userId: userBId, jwtSecret: TEST_JWT_SECRET });

    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  afterEach(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('creates, retrieves, updates, deletes budgets, prevents duplicates, and calculates warning/exceeded states ignoring income', async () => {
    const headersA = { Authorization: `Bearer ${tokenA}` };
    const headersB = { Authorization: `Bearer ${tokenB}` };

    // Seed transactions for User A in Dec 2026: 1 large income (must NOT affect budget) + 2 expenses = 850
    txList.push(
      { userId: userAId, type: 'income', amount: 5000, date: new Date('2026-12-05T00:00:00.000Z') },
      { userId: userAId, type: 'expense', amount: 600, date: new Date('2026-12-10T00:00:00.000Z') },
      { userId: userAId, type: 'expense', amount: 250, date: new Date('2026-12-18T00:00:00.000Z') },
      { userId: userBId, type: 'expense', amount: 9999, date: new Date('2026-12-18T00:00:00.000Z') }
    );

    // Invalid month or negative budget -> 400
    const badMonthRes = await requestHttp(baseUrl, '/api/budgets', {
      method: 'POST',
      headers: headersA,
      body: { month: 13, year: 2026, monthlyLimit: 1000 },
    });
    assert.equal(badMonthRes.status, 400);

    const negBudgetRes = await requestHttp(baseUrl, '/api/budgets', {
      method: 'POST',
      headers: headersA,
      body: { month: 12, year: 2026, monthlyLimit: -50 },
    });
    assert.equal(negBudgetRes.status, 400);

    // Create budget = 1000 -> 850 / 1000 = 85% Warning
    const createRes = await requestHttp(baseUrl, '/api/budgets', {
      method: 'POST',
      headers: headersA,
      body: { month: 12, year: 2026, monthlyLimit: 1000 },
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.json.data.summary.totalExpenses, 850);
    assert.equal(createRes.json.data.summary.remainingBudget, 150);
    assert.equal(createRes.json.data.summary.budgetUsagePercentage, 85);
    assert.equal(createRes.json.data.summary.status, 'warning');

    const budgetId = createRes.json.data.budget.id;

    // Duplicate budget -> 409
    const dupRes = await requestHttp(baseUrl, '/api/budgets', {
      method: 'POST',
      headers: headersA,
      body: { month: 12, year: 2026, monthlyLimit: 1500 },
    });
    assert.equal(dupRes.status, 409);

    // Missing budget period for User A -> 200 with budget: null
    const emptyPeriodRes = await requestHttp(baseUrl, '/api/budgets/11/2026', {
      headers: headersA,
    });
    assert.equal(emptyPeriodRes.status, 200);
    assert.equal(emptyPeriodRes.json.data.budget, null);
    assert.equal(emptyPeriodRes.json.data.summary.hasBudget, false);

    // Update budget limit down to 800 -> 850 / 800 = 106.25% Exceeded
    const updateRes = await requestHttp(baseUrl, `/api/budgets/${budgetId}`, {
      method: 'PUT',
      headers: headersA,
      body: { monthlyLimit: 800 },
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.json.data.summary.remainingBudget, -50);
    assert.equal(updateRes.json.data.summary.budgetUsagePercentage, 106.25);
    assert.equal(updateRes.json.data.summary.status, 'exceeded');

    // User B cannot update or delete User A's budget
    const putB = await requestHttp(baseUrl, `/api/budgets/${budgetId}`, {
      method: 'PUT',
      headers: headersB,
      body: { monthlyLimit: 5000 },
    });
    assert.equal(putB.status, 404);

    const delB = await requestHttp(baseUrl, `/api/budgets/${budgetId}`, {
      method: 'DELETE',
      headers: headersB,
    });
    assert.equal(delB.status, 404);

    // User A deletes own budget -> 200
    const delA = await requestHttp(baseUrl, `/api/budgets/${budgetId}`, {
      method: 'DELETE',
      headers: headersA,
    });
    assert.equal(delA.status, 200);
  });
});
