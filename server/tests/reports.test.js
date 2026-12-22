import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import User from '../models/User.js';
import Budget from '../models/Budget.js';
import Transaction from '../models/Transaction.js';
import { buildTransactionsCsv, formatCsvCell } from '../utils/csv.js';
import { signAccessToken } from '../utils/jwt.js';

const TEST_JWT_SECRET = 'phase5-reports-test-secret-key-32+!!';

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
        resolve({ status: res.statusCode, headers: res.headers, text, json });
      });
    });
    req.on('error', reject);
    req.end();
  });
}

describe('CSV escaping & spreadsheet formula injection protection', () => {
  it('escapes commas, quotes, line breaks, and neutralizes formula triggers', () => {
    assert.equal(formatCsvCell('Coffee, Tea'), '"Coffee, Tea"');
    assert.equal(formatCsvCell('Say "Hi"'), '"Say ""Hi"""');
    assert.equal(formatCsvCell('Line 1\nLine 2'), '"Line 1\nLine 2"');
    assert.equal(formatCsvCell('=CMD("calc")'), '"\'=CMD(""calc"")"');
    assert.equal(formatCsvCell('+SUM(A1:A2)'), "'+SUM(A1:A2)");
    assert.equal(formatCsvCell('-100+200'), "'-100+200");
    assert.equal(formatCsvCell('@HYPERLINK("evil")'), '"\'@HYPERLINK(""evil"")"');
    assert.equal(formatCsvCell('  =1+1'), "'  =1+1");
  });

  it('produces valid header-only CSV when empty', () => {
    assert.equal(
      buildTransactionsCsv([]),
      'Title,Amount,Type,Category,Date,Description\r\n'
    );
  });
});

describe('Phase 5 Reports API & CSV Export endpoint', () => {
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
      let rows = txList.filter((tx) => {
        if (String(tx.userId) !== String(filter.userId)) return false;
        if (filter.date) {
          const time = tx.date.getTime();
          if (filter.date.$gte && time < filter.date.$gte.getTime()) return false;
          if (filter.date.$lt && time >= filter.date.$lt.getTime()) return false;
        }
        return true;
      });

      const queryObj = {
        select() {
          return queryObj;
        },
        sort() {
          rows = [...rows].sort((a, b) => b.date - a.date);
          return queryObj;
        },
        then(resolve, reject) {
          return Promise.resolve(rows).then(resolve, reject);
        },
      };
      return queryObj;
    });

    t.mock.method(Transaction, 'aggregate', async (pipeline) => {
      const rootMatch = pipeline[0].$match;
      const hasFacet = Boolean(pipeline[1].$facet);

      const baseRows = txList.filter((tx) => {
        if (String(tx.userId) !== String(rootMatch.userId)) return false;
        if (rootMatch.type && tx.type !== rootMatch.type) return false;
        const time = tx.date.getTime();
        return time >= rootMatch.date.$gte.getTime() && time < rootMatch.date.$lt.getTime();
      });

      if (!hasFacet) {
        const categoryMap = new Map();
        for (const tx of baseRows) {
          const prev = categoryMap.get(tx.category) || { _id: tx.category, total: 0 };
          prev.total += tx.amount;
          categoryMap.set(tx.category, prev);
        }
        return Array.from(categoryMap.values()).sort((a, b) => b.total - a.total);
      }

      const facetSpec = pipeline[1].$facet;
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
        const prev = trendMap.get(key) || { _id: { year, month, type: tx.type }, total: 0 };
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

  it('requires authentication and valid month/year on reports endpoints', async () => {
    const unauth = await requestHttp(baseUrl, '/api/reports/monthly?month=12&year=2026');
    assert.equal(unauth.status, 401);

    const badMonth = await requestHttp(baseUrl, '/api/reports/monthly?month=13&year=2026', {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(badMonth.status, 400);

    const missingYear = await requestHttp(baseUrl, '/api/reports/category?month=12', {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(missingYear.status, 400);
  });

  it('returns accurate monthly report, category report, and formula-safe user-scoped CSV export', async () => {
    const headers = { Authorization: `Bearer ${tokenA}` };

    budgetList.push({ userId: userAId, month: 12, year: 2026, monthlyLimit: 5000 });

    txList.push(
      {
        _id: new mongoose.Types.ObjectId(),
        userId: userAId,
        title: 'Consulting Income',
        amount: 20000,
        type: 'income',
        category: 'Freelance',
        date: new Date('2026-12-03T00:00:00.000Z'),
        description: 'Client invoice',
      },
      {
        _id: new mongoose.Types.ObjectId(),
        userId: userAId,
        title: '=SUM(A1:A5), Lunch',
        amount: 1200,
        type: 'expense',
        category: 'Food',
        date: new Date('2026-12-10T00:00:00.000Z'),
        description: 'Formula test "quoted"',
      },
      {
        _id: new mongoose.Types.ObjectId(),
        userId: userAId,
        title: 'Metro Card',
        amount: 800,
        type: 'expense',
        category: 'Transportation',
        date: new Date('2026-12-14T00:00:00.000Z'),
        description: 'Line 1\nLine 2',
      },
      {
        _id: new mongoose.Types.ObjectId(),
        userId: userBId,
        title: 'Other User Secret Expense',
        amount: 99999,
        type: 'expense',
        category: 'Other',
        date: new Date('2026-12-15T00:00:00.000Z'),
        description: 'Must not leak',
      }
    );

    // Monthly report
    const monthlyRes = await requestHttp(baseUrl, '/api/reports/monthly?month=12&year=2026', {
      headers,
    });
    assert.equal(monthlyRes.status, 200);
    assert.equal(monthlyRes.json.data.summary.totalIncome, 20000);
    assert.equal(monthlyRes.json.data.summary.totalExpenses, 2000);
    assert.equal(monthlyRes.json.data.summary.netBalance, 18000);
    assert.equal(monthlyRes.json.data.summary.monthlyBudget, 5000);
    assert.equal(monthlyRes.json.data.summary.remainingBudget, 3000);
    assert.equal(monthlyRes.json.data.summary.transactionCount, 3);
    assert.deepEqual(monthlyRes.json.data.highestSpendingCategory, {
      category: 'Food',
      total: 1200,
      percentage: 60,
    });

    // Category report
    const catRes = await requestHttp(baseUrl, '/api/reports/category?month=12&year=2026', {
      headers,
    });
    assert.equal(catRes.status, 200);
    assert.equal(catRes.json.data.totalExpenses, 2000);
    assert.deepEqual(catRes.json.data.categories, [
      { category: 'Food', total: 1200, percentage: 60 },
      { category: 'Transportation', total: 800, percentage: 40 },
    ]);

    // CSV Export
    const csvRes = await requestHttp(baseUrl, '/api/reports/export?month=12&year=2026', {
      headers,
    });
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers['content-type'], /text\/csv/);
    assert.match(
      csvRes.headers['content-disposition'],
      /attachment; filename="pennywise-transactions-2026-12\.csv"/
    );
    assert.equal(csvRes.text.includes('Other User Secret Expense'), false);
    assert.equal(csvRes.text.includes(`"'=SUM(A1:A5), Lunch"`), true);
    assert.equal(csvRes.text.includes('"Formula test ""quoted"""'), true);
    assert.equal(csvRes.text.includes('"Line 1\nLine 2"'), true);

    // Empty CSV export for another month
    const emptyCsvRes = await requestHttp(baseUrl, '/api/reports/export?month=1&year=2025', {
      headers,
    });
    assert.equal(emptyCsvRes.status, 200);
    assert.equal(
      emptyCsvRes.text,
      'Title,Amount,Type,Category,Date,Description\r\n'
    );
  });
});
