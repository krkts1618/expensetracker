import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import User from '../models/User.js';
import { signAccessToken, verifyAccessToken } from '../utils/jwt.js';
import {
  assertResourceOwnership,
  buildUserScopedFilter,
  findOwnedResource,
} from '../utils/ownership.js';

const TEST_JWT_SECRET = 'phase3-super-secure-jwt-secret-key-32+!';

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

function createFindOneQuery(record) {
  return {
    select: async () => record,
    then(resolve, reject) {
      return Promise.resolve(record).then(resolve, reject);
    },
  };
}

describe('JWT signing, verification & user isolation helpers', () => {
  it('includes userId in subject claim and omits password or email from payload', () => {
    const userId = new mongoose.Types.ObjectId().toString();
    const token = signAccessToken({
      userId,
      jwtSecret: TEST_JWT_SECRET,
      jwtExpiresIn: '1h',
    });

    const decoded = verifyAccessToken({ token, jwtSecret: TEST_JWT_SECRET });
    assert.equal(decoded.sub, userId);
    assert.equal(decoded.email, undefined);
    assert.equal(decoded.password, undefined);
  });

  it('rejects tampered or expired JWTs', () => {
    const userId = new mongoose.Types.ObjectId().toString();
    const expiredToken = jwt.sign({}, TEST_JWT_SECRET, {
      subject: userId,
      expiresIn: -10,
      issuer: 'pennywise-api',
      audience: 'pennywise-client',
    });

    assert.throws(
      () => verifyAccessToken({ token: expiredToken, jwtSecret: TEST_JWT_SECRET }),
      (err) => err.name === 'TokenExpiredError'
    );

    assert.throws(
      () => verifyAccessToken({ token: 'tampered.jwt.token', jwtSecret: TEST_JWT_SECRET }),
      (err) => err.name === 'JsonWebTokenError'
    );
  });

  it('enforces strict user data isolation helpers', async (t) => {
    const ownerId = new mongoose.Types.ObjectId().toString();
    const attackerId = new mongoose.Types.ObjectId().toString();
    const resourceId = new mongoose.Types.ObjectId().toString();

    // Client-supplied userId in filter is overwritten by JWT userId
    const filter = buildUserScopedFilter(ownerId, {
      userId: attackerId,
      type: 'expense',
    });
    assert.equal(filter.userId, ownerId);
    assert.equal(filter.type, 'expense');

    // Cross-user ownership assertion raises 403 Forbidden
    assert.throws(
      () => assertResourceOwnership({ _id: resourceId, userId: ownerId }, attackerId, 'Transaction'),
      (err) => err.statusCode === 403
    );

    // findOwnedResource scopes query by { _id, userId } and throws 404 when unowned
    const mockModel = { findOne: async () => null };
    const findSpy = t.mock.method(mockModel, 'findOne');
    await assert.rejects(
      () => findOwnedResource(mockModel, resourceId, attackerId, 'Transaction'),
      (err) => err.statusCode === 404
    );
    assert.deepEqual(findSpy.mock.calls[0].arguments[0], {
      _id: resourceId,
      userId: attackerId,
    });
  });
});

describe('Authentication endpoints (register, login, logout, /me, /users/profile)', () => {
  let server;
  let baseUrl;
  let userStore;

  beforeEach(async (t) => {
    userStore = new Map();

    t.mock.method(User, 'findOne', ({ email }) => {
      const matched = Array.from(userStore.values()).find((u) => u.email === email) || null;
      return createFindOneQuery(matched);
    });

    t.mock.method(User, 'create', async ({ name, email, password }) => {
      const id = new mongoose.Types.ObjectId().toString();
      const now = new Date();
      const doc = { _id: id, name, email, password, createdAt: now, updatedAt: now };
      userStore.set(id, doc);
      return doc;
    });

    t.mock.method(User, 'findById', async (id) => userStore.get(String(id)) || null);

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
      authRateLimitMax: 5,
      jwtSecret: TEST_JWT_SECRET,
      jwtExpiresIn: '1h',
      bcryptRounds: 4,
    });

    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  afterEach(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('registers valid user, hashes password, excludes password from response, and rejects duplicate email', async () => {
    const validUser = {
      name: '  Alex Morgan  ',
      email: 'Alex.Morgan@Example.com',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    };

    const res = await requestHttp(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: validUser,
    });

    assert.equal(res.status, 201);
    assert.equal(res.json.success, true);
    assert.equal(res.json.data.user.name, 'Alex Morgan');
    assert.equal(res.json.data.user.email, 'alex.morgan@example.com');
    assert.equal(res.json.data.user.password, undefined);
    assert.ok(res.json.data.accessToken);
    assert.equal(res.text.includes('Password123!'), false);

    // Stored password must be a bcrypt hash, never plaintext
    const storedUser = userStore.get(res.json.data.user.id);
    assert.notEqual(storedUser.password, 'Password123!');
    assert.match(storedUser.password, /^\$2[aby]\$/);

    // Duplicate email rejected with 409
    const dupRes = await requestHttp(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: validUser,
    });
    assert.equal(dupRes.status, 409);
    assert.equal(dupRes.json.success, false);
  });

  it('rejects invalid registration inputs (empty fields, invalid email, weak password, mismatched confirmation)', async () => {
    const emptyRes = await requestHttp(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {},
    });
    assert.equal(emptyRes.status, 400);

    const badEmailRes = await requestHttp(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Alex',
        email: 'bad-email',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      },
    });
    assert.equal(badEmailRes.status, 400);

    const weakPassRes = await requestHttp(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Alex',
        email: 'alex@example.com',
        password: 'weak',
        confirmPassword: 'weak',
      },
    });
    assert.equal(weakPassRes.status, 400);

    const mismatchRes = await requestHttp(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Alex',
        email: 'alex@example.com',
        password: 'Password123!',
        confirmPassword: 'DifferentPassword123!',
      },
    });
    assert.equal(mismatchRes.status, 400);
  });

  it('authenticates valid credentials and uses identical generic errors for wrong password or unknown email', async () => {
    await requestHttp(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Alex Morgan',
        email: 'alex@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      },
    });

    const loginRes = await requestHttp(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'ALEX@example.com', password: 'Password123!' },
    });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.json.success, true);
    assert.equal(loginRes.json.data.user.password, undefined);
    assert.ok(loginRes.json.data.accessToken);

    const wrongPassRes = await requestHttp(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'alex@example.com', password: 'WrongPassword1!' },
    });
    assert.equal(wrongPassRes.status, 401);

    const unknownEmailRes = await requestHttp(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'nobody@example.com', password: 'Password123!' },
    });
    assert.equal(unknownEmailRes.status, 401);
    assert.equal(wrongPassRes.json.message, unknownEmailRes.json.message);

    const missingFieldsRes = await requestHttp(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: '', password: '' },
    });
    assert.equal(missingFieldsRes.status, 400);
  });

  it('rate limits repeated login attempts with 429', async () => {
    for (let i = 0; i < 5; i += 1) {
      await requestHttp(baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: 'nobody@example.com', password: 'WrongPassword1!' },
      });
    }

    const limitedRes = await requestHttp(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'nobody@example.com', password: 'WrongPassword1!' },
    });
    assert.equal(limitedRes.status, 429);
    assert.equal(limitedRes.json.success, false);
  });

  it('verifies /api/auth/me, /api/users/profile, deleted user tokens, expired tokens, and logout', async () => {
    const regRes = await requestHttp(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Alex Morgan',
        email: 'alex@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      },
    });
    const token = regRes.json.data.accessToken;
    const userId = regRes.json.data.user.id;

    // Valid token -> /api/auth/me and /api/users/profile succeed without password
    const meRes = await requestHttp(baseUrl, '/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.json.data.user.id, userId);
    assert.equal(meRes.json.data.user.password, undefined);

    const profileRes = await requestHttp(baseUrl, '/api/users/profile', {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(profileRes.status, 200);
    assert.equal(profileRes.json.data.user.email, 'alex@example.com');

    // Missing / invalid / expired JWT -> 401
    const missingRes = await requestHttp(baseUrl, '/api/auth/me');
    assert.equal(missingRes.status, 401);

    const invalidRes = await requestHttp(baseUrl, '/api/auth/me', {
      headers: { Authorization: 'Bearer not.a.real.token' },
    });
    assert.equal(invalidRes.status, 401);

    const expiredToken = jwt.sign({}, TEST_JWT_SECRET, {
      subject: userId,
      expiresIn: -5,
      issuer: 'pennywise-api',
      audience: 'pennywise-client',
    });
    const expiredRes = await requestHttp(baseUrl, '/api/auth/me', {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    assert.equal(expiredRes.status, 401);

    // Deleted user with previously issued valid token -> 401
    userStore.delete(userId);
    const deletedUserRes = await requestHttp(baseUrl, '/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(deletedUserRes.status, 401);

    // Logout response accurately describes stateless client clearing
    const logoutRes = await requestHttp(baseUrl, '/api/auth/logout', { method: 'POST' });
    assert.equal(logoutRes.status, 200);
    assert.equal(logoutRes.json.success, true);
    assert.equal(logoutRes.json.data.stateless, true);
  });
});
