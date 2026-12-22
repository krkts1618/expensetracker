import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { loadEnvironment } from '../config/env.js';
import { redactMongoUri } from '../utils/sanitizeLog.js';
import { signAccessToken } from '../utils/jwt.js';
import { createApp } from '../app.js';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import Budget from '../models/Budget.js';

const TEST_JWT_SECRET = 'test-secret-key-with-more-than-32-chars!!';

function requestHttp(baseUrl, path, { method = 'GET', headers = {}, body = undefined, rawBody = undefined } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const payload =
      rawBody !== undefined
        ? rawBody
        : body !== undefined
          ? JSON.stringify(body)
          : null;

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
          resolve({ status: res.statusCode, headers: res.headers, text, json });
        });
      }
    );

    req.on('error', reject);
    if (payload !== null) {
      req.write(payload);
    }
    req.end();
  });
}

describe('Environment validation & log sanitization', () => {
  it('throws when MONGODB_URI or JWT_SECRET is missing', () => {
    assert.throws(
      () => loadEnvironment({ env: { NODE_ENV: 'development' }, skipDotenv: true }),
      /MONGODB_URI is required/
    );

    assert.throws(
      () =>
        loadEnvironment({
          env: {
            NODE_ENV: 'development',
            MONGODB_URI: 'mongodb+srv://user:pass@cluster.example.mongodb.net/pennywise',
          },
          skipDotenv: true,
        }),
      /JWT_SECRET is required/
    );
  });

  it('rejects wildcard CORS origin and weak secrets in production', () => {
    assert.throws(
      () =>
        loadEnvironment({
          env: {
            NODE_ENV: 'production',
            MONGODB_URI: 'mongodb+srv://user:pass@cluster.example.mongodb.net/pennywise',
            JWT_SECRET: TEST_JWT_SECRET,
            CLIENT_URL: '*',
          },
          skipDotenv: true,
        }),
      /cannot use wildcard/
    );

    assert.throws(
      () =>
        loadEnvironment({
          env: {
            NODE_ENV: 'production',
            MONGODB_URI: 'mongodb+srv://user:pass@cluster.example.mongodb.net/pennywise',
            JWT_SECRET: 'too-short-secret',
            CLIENT_URL: 'https://pennywise.example.com',
          },
          skipDotenv: true,
        }),
      /at least 32 characters/
    );
  });

  it('rejects invalid BCRYPT_ROUNDS', () => {
    assert.throws(
      () =>
        loadEnvironment({
          env: {
            NODE_ENV: 'production',
            MONGODB_URI: 'mongodb+srv://user:pass@cluster.example.mongodb.net/pennywise',
            JWT_SECRET: TEST_JWT_SECRET,
            CLIENT_URL: 'https://pennywise.example.com',
            BCRYPT_ROUNDS: '4',
          },
          skipDotenv: true,
        }),
      /BCRYPT_ROUNDS/
    );
  });

  it('redacts embedded MongoDB credentials from strings', () => {
    const redacted = redactMongoUri(
      'mongodb+srv://dbadmin:supersecret@cluster0.mongodb.net/pennywise'
    );
    assert.equal(redacted.includes('supersecret'), false);
    assert.equal(redacted.includes('dbadmin'), false);
    assert.match(redacted, /<redacted>:<redacted>@cluster0\.mongodb\.net/);
  });
});

describe('Mongoose schema constraints & indexes', () => {
  it('excludes password from default User queries and JSON output', () => {
    assert.equal(User.schema.path('password').options.select, false);

    const invalidUser = new User({ name: 'A', email: 'not-an-email', password: 'short' });
    const validationError = invalidUser.validateSync();
    assert.ok(validationError.errors.name);
    assert.ok(validationError.errors.email);
    assert.ok(validationError.errors.password);

    const userWithHash = new User({
      name: 'Alex Morgan',
      email: 'alex@example.com',
      password: 'hashed-password-placeholder',
    });
    assert.equal(userWithHash.toJSON().password, undefined);
  });

  it('enforces positive Transaction amount, valid type enum, and compound indexes', () => {
    const tx = new Transaction({
      userId: new mongoose.Types.ObjectId(),
      title: 'Coffee',
      amount: -5,
      type: 'transfer',
      category: 'Food',
      date: new Date(),
    });
    const validationError = tx.validateSync();
    assert.ok(validationError.errors.amount);
    assert.ok(validationError.errors.type);

    const indexes = Transaction.schema.indexes().map(([fields]) => Object.keys(fields).join(','));
    assert.ok(indexes.includes('userId,date'));
    assert.ok(indexes.includes('userId,type'));
    assert.ok(indexes.includes('userId,category'));
  });

  it('enforces Budget month/year ranges, positive limit, and compound unique index', () => {
    const budget = new Budget({
      userId: new mongoose.Types.ObjectId(),
      month: 13,
      year: 1990,
      monthlyLimit: 0,
    });
    const validationError = budget.validateSync();
    assert.ok(validationError.errors.month);
    assert.ok(validationError.errors.year);
    assert.ok(validationError.errors.monthlyLimit);

    const uniqueIndex = Budget.schema
      .indexes()
      .find(([fields, opts]) => fields.userId === 1 && fields.month === 1 && fields.year === 1 && opts.unique);
    assert.ok(uniqueIndex);
  });
});

describe('Express API routes, security & error handling', () => {
  let server;
  let baseUrl;
  const mockUserId = new mongoose.Types.ObjectId().toString();
  let validToken;

  before(async () => {
    const app = createApp({
      nodeEnv: 'production',
      isProduction: true,
      port: 0,
      mongodbUri: 'mongodb://localhost:27017/pennywise_test',
      clientUrls: ['http://localhost:5173'],
      jsonBodyLimit: '100kb',
      rateLimitWindowMs: 60000,
      rateLimitMax: 100,
      authRateLimitWindowMs: 60000,
      authRateLimitMax: 20,
      jwtSecret: TEST_JWT_SECRET,
      jwtExpiresIn: '1h',
      bcryptRounds: 4,
    });

    validToken = signAccessToken({
      userId: mockUserId,
      jwtSecret: TEST_JWT_SECRET,
      jwtExpiresIn: '1h',
    });

    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('GET /api/health returns 200 with structured status payload', async () => {
    const res = await requestHttp(baseUrl, '/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.json.success, true);
    assert.equal(res.json.data.status, 'ok');
    assert.ok('database' in res.json.data);
  });

  it('returns 404 on unknown routes', async () => {
    const res = await requestHttp(baseUrl, '/api/nonexistent-endpoint');
    assert.equal(res.status, 404);
    assert.equal(res.json.success, false);
    assert.equal(res.json.stack, undefined);
  });

  it('returns 400 on malformed JSON body', async () => {
    const res = await requestHttp(baseUrl, '/api/auth/login', {
      method: 'POST',
      rawBody: '{"email": "Broken JSON"',
    });
    assert.equal(res.status, 400);
    assert.equal(res.json.success, false);
    assert.match(res.json.message, /Malformed JSON/);
  });

  it('rejects unauthenticated requests to protected routes with 401', async () => {
    const profileRes = await requestHttp(baseUrl, '/api/users/profile');
    assert.equal(profileRes.status, 401);
    assert.equal(profileRes.json.success, false);

    const txRes = await requestHttp(baseUrl, '/api/transactions');
    assert.equal(txRes.status, 401);

    const budgetRes = await requestHttp(baseUrl, '/api/budgets');
    assert.equal(budgetRes.status, 401);
  });

  it('validates invalid transaction and budget inputs for authenticated requests', async (t) => {
    t.mock.method(User, 'findById', async (id) =>
      String(id) === mockUserId
        ? {
            _id: mockUserId,
            name: 'Alex Morgan',
            email: 'alex@example.com',
            createdAt: new Date(),
            updatedAt: new Date(),
          }
        : null
    );

    const authHeaders = { Authorization: `Bearer ${validToken}` };

    const badIdRes = await requestHttp(baseUrl, '/api/transactions/not-a-valid-id', {
      headers: authHeaders,
    });
    assert.equal(badIdRes.status, 400);
    assert.equal(badIdRes.json.success, false);
    assert.ok(Array.isArray(badIdRes.json.errors));

    const badPayloadRes = await requestHttp(baseUrl, '/api/transactions', {
      method: 'POST',
      headers: authHeaders,
      body: { title: '', amount: -20, type: 'invalid', category: '', date: 'bad-date' },
    });
    assert.equal(badPayloadRes.status, 400);
    assert.equal(badPayloadRes.json.success, false);
    assert.ok(badPayloadRes.json.errors.length >= 4);

    const badCategoryRes = await requestHttp(baseUrl, '/api/transactions', {
      method: 'POST',
      headers: authHeaders,
      body: {
        title: 'Salary Entry',
        amount: 500,
        type: 'expense',
        category: 'Salary',
        date: '2026-12-22',
      },
    });
    assert.equal(badCategoryRes.status, 400);

    const badBudgetRes = await requestHttp(baseUrl, '/api/budgets/13/2026', {
      headers: authHeaders,
    });
    assert.equal(badBudgetRes.status, 400);
  });

  it('blocks disallowed CORS origins with 403', async () => {
    const res = await requestHttp(baseUrl, '/api/health', {
      headers: { Origin: 'https://malicious.example.com' },
    });
    assert.equal(res.status, 403);
    assert.equal(res.json.success, false);
  });
});
