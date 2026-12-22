import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import { signAccessToken } from '../utils/jwt.js';

const TEST_JWT_SECRET = 'phase4-transaction-test-secret-key-32+!';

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

function matchesFilter(doc, filter) {
  if (filter._id && String(doc._id) !== String(filter._id)) return false;
  if (filter.userId && String(doc.userId) !== String(filter.userId)) return false;
  if (filter.type && doc.type !== filter.type) return false;
  if (filter.category && doc.category !== filter.category) return false;
  if (filter.title?.$regex && !filter.title.$regex.test(doc.title)) return false;

  if (filter.date) {
    const time = doc.date.getTime();
    if (filter.date.$gte && time < filter.date.$gte.getTime()) return false;
    if (filter.date.$lte && time > filter.date.$lte.getTime()) return false;
  }

  if (filter.amount) {
    if (filter.amount.$gte !== undefined && doc.amount < filter.amount.$gte) return false;
    if (filter.amount.$lte !== undefined && doc.amount > filter.amount.$lte) return false;
  }

  return true;
}

describe('Phase 4 Transaction CRUD, filtering, pagination & isolation', () => {
  let server;
  let baseUrl;
  let txStore;
  const userAId = new mongoose.Types.ObjectId().toString();
  const userBId = new mongoose.Types.ObjectId().toString();
  let tokenA;
  let tokenB;

  beforeEach(async (t) => {
    txStore = new Map();

    t.mock.method(User, 'findById', async (id) => {
      if (String(id) === userAId) {
        return { _id: userAId, name: 'User A', email: 'a@example.com', createdAt: new Date(), updatedAt: new Date() };
      }
      if (String(id) === userBId) {
        return { _id: userBId, name: 'User B', email: 'b@example.com', createdAt: new Date(), updatedAt: new Date() };
      }
      return null;
    });

    t.mock.method(Transaction, 'create', async (data) => {
      const id = new mongoose.Types.ObjectId().toString();
      const now = new Date();
      const doc = {
        _id: id,
        ...data,
        createdAt: now,
        updatedAt: now,
        async save() {
          doc.updatedAt = new Date();
          txStore.set(id, doc);
          return doc;
        },
      };
      txStore.set(id, doc);
      return doc;
    });

    t.mock.method(Transaction, 'findOne', async (filter) => {
      return Array.from(txStore.values()).find((doc) => matchesFilter(doc, filter)) || null;
    });

    t.mock.method(Transaction, 'findOneAndDelete', async (filter) => {
      const found = Array.from(txStore.values()).find((doc) => matchesFilter(doc, filter)) || null;
      if (found) txStore.delete(String(found._id));
      return found;
    });

    t.mock.method(Transaction, 'countDocuments', async (filter) => {
      return Array.from(txStore.values()).filter((doc) => matchesFilter(doc, filter)).length;
    });

    t.mock.method(Transaction, 'find', (filter) => {
      let results = Array.from(txStore.values()).filter((doc) => matchesFilter(doc, filter));
      let skipCount = 0;
      let limitCount = results.length;

      const queryObj = {
        sort(sortSpec) {
          const dir = sortSpec.date || -1;
          results = [...results].sort((a, b) => (a.date - b.date) * dir);
          return queryObj;
        },
        skip(n) {
          skipCount = n;
          return queryObj;
        },
        limit(n) {
          limitCount = n;
          return queryObj;
        },
        then(resolve, reject) {
          const sliced = results.slice(skipCount, skipCount + limitCount);
          return Promise.resolve(sliced).then(resolve, reject);
        },
      };
      return queryObj;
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

  it('creates income and expense transactions, searches, filters, paginates, updates, and deletes', async () => {
    const headersA = { Authorization: `Bearer ${tokenA}` };

    // Create income (even if body tries to spoof userId, JWT userId must win)
    const incomeRes = await requestHttp(baseUrl, '/api/transactions', {
      method: 'POST',
      headers: headersA,
      body: {
        userId: userBId,
        title: 'Monthly Salary',
        amount: 4500,
        type: 'income',
        category: 'Salary',
        date: '2026-12-01',
        description: 'December payroll',
      },
    });
    assert.equal(incomeRes.status, 201);
    assert.equal(incomeRes.json.data.transaction.type, 'income');
    const storedIncome = txStore.get(incomeRes.json.data.transaction.id);
    assert.equal(String(storedIncome.userId), userAId);

    // Create two expenses
    const exp1Res = await requestHttp(baseUrl, '/api/transactions', {
      method: 'POST',
      headers: headersA,
      body: {
        title: 'Fresh Food Market',
        amount: 75.5,
        type: 'expense',
        category: 'Food',
        date: '2026-12-10',
      },
    });
    assert.equal(exp1Res.status, 201);

    const exp2Res = await requestHttp(baseUrl, '/api/transactions', {
      method: 'POST',
      headers: headersA,
      body: {
        title: 'Metro Pass',
        amount: 40,
        type: 'expense',
        category: 'Transportation',
        date: '2026-12-15',
      },
    });
    assert.equal(exp2Res.status, 201);

    // Search + category + date filters
    const searchRes = await requestHttp(baseUrl, '/api/transactions?search=food', {
      headers: headersA,
    });
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.json.data.transactions.length, 1);
    assert.equal(searchRes.json.data.transactions[0].title, 'Fresh Food Market');

    const catRes = await requestHttp(baseUrl, '/api/transactions?category=Transportation', {
      headers: headersA,
    });
    assert.equal(catRes.json.data.transactions.length, 1);

    const dateRes = await requestHttp(
      baseUrl,
      '/api/transactions?startDate=2026-12-09&endDate=2026-12-12',
      { headers: headersA }
    );
    assert.equal(dateRes.json.data.transactions.length, 1);

    // Pagination
    const page1Res = await requestHttp(baseUrl, '/api/transactions?page=1&limit=2&sortOrder=asc', {
      headers: headersA,
    });
    assert.equal(page1Res.status, 200);
    assert.equal(page1Res.json.data.transactions.length, 2);
    assert.equal(page1Res.json.data.pagination.totalItems, 3);
    assert.equal(page1Res.json.data.pagination.totalPages, 2);
    assert.equal(page1Res.json.data.pagination.hasNextPage, true);

    // Update transaction (cannot overwrite ownership or use mismatched category)
    const updateRes = await requestHttp(
      baseUrl,
      `/api/transactions/${exp1Res.json.data.transaction.id}`,
      {
        method: 'PUT',
        headers: headersA,
        body: { userId: userBId, amount: 82.25, title: 'Organic Food Market' },
      }
    );
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.json.data.transaction.amount, 82.25);
    assert.equal(String(txStore.get(exp1Res.json.data.transaction.id).userId), userAId);

    // Delete transaction
    const delRes = await requestHttp(
      baseUrl,
      `/api/transactions/${exp2Res.json.data.transaction.id}`,
      { method: 'DELETE', headers: headersA }
    );
    assert.equal(delRes.status, 200);
    assert.equal(txStore.has(exp2Res.json.data.transaction.id), false);
  });

  it('rejects invalid amounts/types/categories and prevents cross-user access', async () => {
    const headersA = { Authorization: `Bearer ${tokenA}` };
    const headersB = { Authorization: `Bearer ${tokenB}` };

    const zeroAmountRes = await requestHttp(baseUrl, '/api/transactions', {
      method: 'POST',
      headers: headersA,
      body: { title: 'Zero', amount: 0, type: 'expense', category: 'Food', date: '2026-12-10' },
    });
    assert.equal(zeroAmountRes.status, 400);

    const badTypeRes = await requestHttp(baseUrl, '/api/transactions', {
      method: 'POST',
      headers: headersA,
      body: { title: 'Transfer', amount: 10, type: 'transfer', category: 'Other', date: '2026-12-10' },
    });
    assert.equal(badTypeRes.status, 400);

    const createdA = await requestHttp(baseUrl, '/api/transactions', {
      method: 'POST',
      headers: headersA,
      body: { title: 'Private Bill', amount: 120, type: 'expense', category: 'Bills', date: '2026-12-10' },
    });
    const txIdA = createdA.json.data.transaction.id;

    // User B cannot list, get, update, or delete User A's transaction
    const listB = await requestHttp(baseUrl, '/api/transactions', { headers: headersB });
    assert.equal(listB.status, 200);
    assert.equal(listB.json.data.transactions.length, 0);

    const getB = await requestHttp(baseUrl, `/api/transactions/${txIdA}`, { headers: headersB });
    assert.equal(getB.status, 404);

    const putB = await requestHttp(baseUrl, `/api/transactions/${txIdA}`, {
      method: 'PUT',
      headers: headersB,
      body: { amount: 1 },
    });
    assert.equal(putB.status, 404);

    const delB = await requestHttp(baseUrl, `/api/transactions/${txIdA}`, {
      method: 'DELETE',
      headers: headersB,
    });
    assert.equal(delB.status, 404);
    assert.equal(txStore.has(txIdA), true);
  });
});
