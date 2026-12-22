import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import User from '../models/User.js';
import Budget from '../models/Budget.js';
import Transaction from '../models/Transaction.js';
import { getSixMonthWindowUtc } from '../utils/period.js';
import { signAccessToken } from '../utils/jwt.js';

const TEST_JWT_SECRET = 'phase5-analytics-test-secret-key-32+!';

function requestHttp(baseUrl, path, { headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const req = http.request(url, { method: 'GET', headers }, (res) => {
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
    });
    req.on('error', reject);
    req.end();
  });
}

describe('Period year-boundary calculation', () => {
  it('generates 6 chronological calendar months crossing year boundaries', () => {
    const { buckets, windowStart, windowEnd } = getSixMonthWindowUtc(2, 2026);
    assert.equal(buckets.length, 6);
    assert.deepEqual(
      buckets.map((b) => `${b.year}-${b.month}`),
      ['2025-9', '2025-10', '2025-11', '2025-12', '2026-1', '2026-2']
    );
    assert.equal(windowStart.toISOString(), '2025-09-01T00:00:00.000Z');
    assert.equal(windowEnd.toISOString(), '2026-03-01T00:00:00.000Z');
  });
});

describe('Phase 5 Dashboard Analytics API', () => {
  let server;
  let baseUrl;
  let txList;
  let budgetList;
  const userAId = new mongoose.Types.ObjectId().toString();
  const userBId = new mongoose.Types.ObjectId().toString();
  let tokenA;

  beforeEach(async (t) => {
    txList = [];
    budgetList = [];

    t.mock.method(User, 'findById', async (id) => {
      if (String(id) === userAId) {
        return { _id: userAId, name: 'User A', email: 'a@example.com', createdAt: new Date(), updatedAt: new Date() };
      }
      if (String(id) === userBId) {
        return { _id: userBId, name: 'User B', email: 'b@example.com', createdAt: new Date(), updatedAt: new Date() };
      }
      return null;
    });

    t.mock.method(Budget, 'findOne', async (filter) => {
      return (
        budgetList.find(
          (b) =>
            String(b.userId) === String(filter.userId) &&
            b.month === filter.month &&
            b.year === filter.year
        ) || null
      );
    });

    t.mock.method(Transaction, 'find', (filter) => {
      let rows = txList.filter((tx) => String(tx.userId) === String(filter.userId));
      let limitVal = rows.length;
      const queryObj = {
        sort() {
          rows = [...rows].sort((a, b) => b.date - a.date);
          return queryObj;
        },
        limit(n) {
          limitVal = n;
          return queryObj;
        },
        then(resolve, reject) {
          return Promise.resolve(rows.slice(0, limitVal)).then(resolve, reject);
        },
      };
      return queryObj;
    });

    // Simulates the $facet pipeline from analyticsService.js accurately
    t.mock.method(Transaction, 'aggregate', async (pipeline) => {
      const rootMatch = pipeline[0].$match;
      const facetSpec = pipeline[1].$facet;

      const baseRows = txList.filter((tx) => {
        if (String(tx.userId) !== String(rootMatch.userId)) return false;
        const time = tx.date.getTime();
        return time >= rootMatch.date.$gte.getTime() && time < rootMatch.date.$lt.getTime();
      });

      const monthRange = facetSpec.monthlyTotals[0].$match.date;
      const monthRows = baseRows.filter((tx) => {
        const time = tx.date.getTime();
        return time >= monthRange.$gte.getTime() && time < monthRange.$lt.getTime();
      });

      const totalsMap = new Map();
      for (const tx of monthRows) {
        const prev = totalsMap.get(tx.type) || { _id: tx.type, total: 0, count: 0 };
        prev.total += tx.amount;
        prev.count += 1;
        totalsMap.set(tx.type, prev);
      }

      const categoryMap = new Map();
      for (const tx of monthRows.filter((item) => item.type === 'expense')) {
        const prev = categoryMap.get(tx.category) || { _id: tx.category, total: 0 };
        prev.total += tx.amount;
        categoryMap.set(tx.category, prev);
      }

      const trendMap = new Map();
      for (const tx of baseRows) {
        const year = tx.date.getUTCFullYear();
        const month = tx.date.getUTCMonth() + 1;
        const key = `${year}-${month}-${tx.type}`;
        const prev = trendMap.get(key) || {
          _id: { year, month, type: tx.type },
          total: 0,
        };
        prev.total += tx.amount;
        trendMap.set(key, prev);
      }

      return [
        {
          monthlyTotals: Array.from(totalsMap.values()),
          categoryBreakdown: Array.from(categoryMap.values()).sort((a, b) => b.total - a.total),
          monthlyTrend: Array.from(trendMap.values()),
        },
      ];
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

    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  afterEach(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('handles empty user account safely without division errors', async () => {
    const res = await requestHttp(baseUrl, '/api/analytics/dashboard?month=12&year=2026', {
      headers: { Authorization: `Bearer ${tokenA}` },
    });

    assert.equal(res.status, 200);
    assert.deepEqual(res.json.data.summary, {
      totalIncome: 0,
      totalExpenses: 0,
      availableBalance: 0,
      monthlyBudget: 0,
      hasBudget: false,
      remainingBudget: 0,
      budgetUsagePercentage: 0,
      budgetStatus: 'unconfigured',
    });
    assert.equal(res.json.data.highestSpendingCategory, null);
    assert.deepEqual(res.json.data.recentTransactions, []);
    assert.deepEqual(res.json.data.categoryBreakdown, []);
    assert.equal(res.json.data.monthlyTrend.length, 6);
  });

  it('handles income-only and expense-only scenarios accurately', async () => {
    const headers = { Authorization: `Bearer ${tokenA}` };

    // Income only
    txList.push({
      _id: new mongoose.Types.ObjectId(),
      userId: userAId,
      title: 'Salary',
      amount: 50000,
      type: 'income',
      category: 'Salary',
      date: new Date('2026-12-01T00:00:00.000Z'),
      description: '',
    });

    const incomeOnlyRes = await requestHttp(
      baseUrl,
      '/api/analytics/dashboard?month=12&year=2026',
      { headers }
    );
    assert.equal(incomeOnlyRes.json.data.summary.totalIncome, 50000);
    assert.equal(incomeOnlyRes.json.data.summary.totalExpenses, 0);
    assert.equal(incomeOnlyRes.json.data.summary.availableBalance, 50000);
    assert.equal(incomeOnlyRes.json.data.highestSpendingCategory, null);

    // Switch to November 2026 with expenses only and no budget
    txList.push({
      _id: new mongoose.Types.ObjectId(),
      userId: userAId,
      title: 'Rent',
      amount: 18000,
      type: 'expense',
      category: 'Housing',
      date: new Date('2026-11-05T00:00:00.000Z'),
      description: '',
    });

    const expenseOnlyRes = await requestHttp(
      baseUrl,
      '/api/analytics/dashboard?month=11&year=2026',
      { headers }
    );
    assert.equal(expenseOnlyRes.json.data.summary.totalIncome, 0);
    assert.equal(expenseOnlyRes.json.data.summary.totalExpenses, 18000);
    assert.equal(expenseOnlyRes.json.data.summary.availableBalance, -18000);
    assert.equal(expenseOnlyRes.json.data.summary.hasBudget, false);
    assert.deepEqual(expenseOnlyRes.json.data.highestSpendingCategory, {
      category: 'Housing',
      total: 18000,
      percentage: 100,
    });
  });

  it('computes multi-month trend across year boundaries, top 5 recent transactions, category breakdown, and user isolation', async () => {
    const headers = { Authorization: `Bearer ${tokenA}` };

    budgetList.push(
      { userId: userAId, month: 2, year: 2026, monthlyLimit: 10000 },
      { userId: userBId, month: 2, year: 2026, monthlyLimit: 999999 }
    );

    // User A transactions across Nov 2025, Jan 2026, Feb 2026 (6 tx total -> latest 5 returned)
    txList.push(
      { _id: new mongoose.Types.ObjectId(), userId: userAId, title: 'Nov Freelance', amount: 12000, type: 'income', category: 'Freelance', date: new Date('2025-11-10T00:00:00.000Z') },
      { _id: new mongoose.Types.ObjectId(), userId: userAId, title: 'Jan Travel', amount: 3000, type: 'expense', category: 'Travel', date: new Date('2026-01-12T00:00:00.000Z') },
      { _id: new mongoose.Types.ObjectId(), userId: userAId, title: 'Feb Salary', amount: 40000, type: 'income', category: 'Salary', date: new Date('2026-02-01T00:00:00.000Z') },
      { _id: new mongoose.Types.ObjectId(), userId: userAId, title: 'Feb Food 1', amount: 4500, type: 'expense', category: 'Food', date: new Date('2026-02-05T00:00:00.000Z') },
      { _id: new mongoose.Types.ObjectId(), userId: userAId, title: 'Feb Shopping', amount: 2500, type: 'expense', category: 'Shopping', date: new Date('2026-02-10T00:00:00.000Z') },
      { _id: new mongoose.Types.ObjectId(), userId: userAId, title: 'Feb Food 2', amount: 1500, type: 'expense', category: 'Food', date: new Date('2026-02-15T00:00:00.000Z') },
      // User B decoy records (must NEVER appear in User A results)
      { _id: new mongoose.Types.ObjectId(), userId: userBId, title: 'User B Secret', amount: 99999, type: 'expense', category: 'Other', date: new Date('2026-02-20T00:00:00.000Z') }
    );

    const res = await requestHttp(baseUrl, '/api/analytics/dashboard?month=2&year=2026', {
      headers,
    });
    assert.equal(res.status, 200);

    const { summary, highestSpendingCategory, categoryBreakdown, monthlyTrend, recentTransactions } =
      res.json.data;

    // Feb 2026: Income = 40000, Expenses = 4500 + 2500 + 1500 = 8500, Net = 31500, Budget = 10000, Remaining = 1500 (85%)
    assert.equal(summary.totalIncome, 40000);
    assert.equal(summary.totalExpenses, 8500);
    assert.equal(summary.availableBalance, 31500);
    assert.equal(summary.monthlyBudget, 10000);
    assert.equal(summary.remainingBudget, 1500);
    assert.equal(summary.budgetUsagePercentage, 85);
    assert.equal(summary.budgetStatus, 'warning');

    // Food = 6000 (70.59%), Shopping = 2500 (29.41%)
    assert.equal(categoryBreakdown.length, 2);
    assert.deepEqual(highestSpendingCategory, {
      category: 'Food',
      total: 6000,
      percentage: 70.59,
    });
    assert.deepEqual(categoryBreakdown[1], {
      category: 'Shopping',
      total: 2500,
      percentage: 29.41,
    });

    // Latest 5 transactions belonging ONLY to User A
    assert.equal(recentTransactions.length, 5);
    assert.equal(recentTransactions.some((tx) => tx.title === 'User B Secret'), false);
    assert.equal(recentTransactions[0].title, 'Feb Food 2');

    // 6-month trend crosses year boundary cleanly (Sep 2025..Feb 2026)
    assert.equal(monthlyTrend.length, 6);
    assert.deepEqual(
      monthlyTrend.map((m) => `${m.year}-${m.month}`),
      ['2025-9', '2025-10', '2025-11', '2025-12', '2026-1', '2026-2']
    );
    assert.equal(monthlyTrend[2].income, 12000);
    assert.equal(monthlyTrend[4].expenses, 3000);
    assert.equal(monthlyTrend[5].income, 40000);
    assert.equal(monthlyTrend[5].expenses, 8500);
  });
});
