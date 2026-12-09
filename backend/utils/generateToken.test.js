import test from 'node:test';
import assert from 'node:assert/strict';
import User from '../models/User.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashRefreshToken,
} from './generateToken.js';
import { refreshAccessToken, getSession, logout } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const createMockRes = () => {
  const cookies = {};
  const headers = {};
  return {
    statusCode: 200,
    body: null,
    cookies,
    headers,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
    cookie(name, value, options) {
      cookies[name] = { value, options };
      return this;
    },
    setHeader(name, value) {
      headers[name] = value;
    },
  };
};

test('issues distinct access and refresh tokens and enforces token type checks', () => {
  const accessToken = generateAccessToken('user-123', 'student');
  const refreshToken = generateRefreshToken('user-123', 'student');

  const decodedAccess = verifyAccessToken(accessToken);
  assert.equal(decodedAccess.id, 'user-123');
  assert.equal(decodedAccess.role, 'student');
  assert.equal(decodedAccess.type, 'access');

  const decodedRefresh = verifyRefreshToken(refreshToken);
  assert.equal(decodedRefresh.id, 'user-123');
  assert.equal(decodedRefresh.role, 'student');
  assert.equal(decodedRefresh.type, 'refresh');

  assert.throws(() => verifyAccessToken(refreshToken), /Invalid access token|invalid signature/);
  assert.throws(() => verifyRefreshToken(accessToken), /Invalid refresh token|invalid signature/);
});

test('refreshAccessToken rotates refresh token and rejects reuse of old token', async (t) => {
  const oldRefreshToken = generateRefreshToken('user-123', 'student');
  const oldHash = hashRefreshToken(oldRefreshToken);

  const mockUser = {
    _id: 'user-123',
    role: 'student',
    isActive: true,
    refreshTokens: [
      {
        tokenHash: oldHash,
        expiresAt: new Date(Date.now() + 60_000),
      },
    ],
    async save() {
      return this;
    },
  };

  t.mock.method(User, 'findById', () => ({
    select: async () => mockUser,
  }));

  // 1. Valid refresh rotates token
  const res1 = createMockRes();
  await refreshAccessToken(
    { cookies: { refreshToken: oldRefreshToken }, body: {} },
    res1,
    (err) => {
      throw err;
    }
  );

  assert.equal(res1.statusCode, 200);
  assert.equal(res1.body.success, true);
  assert.ok(res1.body.accessToken);
  assert.ok(res1.body.refreshToken);
  assert.notEqual(res1.body.refreshToken, oldRefreshToken);
  assert.equal(mockUser.refreshTokens.length, 1);
  assert.notEqual(mockUser.refreshTokens[0].tokenHash, oldHash);

  // 2. Reusing rotated-out refresh token is rejected
  const res2 = createMockRes();
  await refreshAccessToken(
    { cookies: {}, body: { refreshToken: oldRefreshToken } },
    res2,
    (err) => {
      throw err;
    }
  );

  assert.equal(res2.statusCode, 401);
  assert.equal(res2.body.success, false);
});

test('logout revokes refresh token hash and clears auth cookies', async (t) => {
  const refreshToken = generateRefreshToken('user-123', 'student');
  const expectedHash = hashRefreshToken(refreshToken);

  let pulledHash = null;
  t.mock.method(User, 'updateOne', async (_query, update) => {
    pulledHash = update.$pull?.refreshTokens?.tokenHash;
    return { modifiedCount: 1 };
  });

  const res = createMockRes();
  await logout(
    { cookies: { refreshToken }, body: {} },
    res,
    (err) => {
      throw err;
    }
  );

  assert.equal(res.statusCode, 200);
  assert.equal(pulledHash, expectedHash);
  assert.equal(res.cookies.token.value, '');
  assert.equal(res.cookies.refreshToken.value, '');
});

test('protect re-stores removed access token cookie when Bearer and refresh cookie exist', async (t) => {
  const accessToken = generateAccessToken('user-123', 'student');
  const refreshToken = generateRefreshToken('user-123', 'student');

  t.mock.method(User, 'findById', () => ({
    select: async () => ({ _id: 'user-123', role: 'student', isActive: true }),
  }));

  const req = {
    headers: { authorization: `Bearer ${accessToken}` },
    cookies: { refreshToken },
  };
  const res = createMockRes();
  let nextCalled = false;

  await protect(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.ok(res.cookies.token?.value);
  assert.equal(res.headers['X-New-Access-Token'], res.cookies.token.value);
});

test('getSession restores and updates both tokens when access token cookie is removed', async (t) => {
  const oldRefreshToken = generateRefreshToken('user-123', 'student');
  const oldHash = hashRefreshToken(oldRefreshToken);

  const mockUser = {
    _id: 'user-123',
    name: 'Test Student',
    email: 'student@example.com',
    role: 'student',
    isActive: true,
    refreshTokens: [
      {
        tokenHash: oldHash,
        expiresAt: new Date(Date.now() + 60_000),
      },
    ],
    async save() {
      return this;
    },
  };

  t.mock.method(User, 'findById', () => ({
    select: async () => mockUser,
  }));

  const res = createMockRes();
  await getSession(
    { headers: {}, cookies: { refreshToken: oldRefreshToken } },
    res,
    (err) => {
      throw err;
    }
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.authenticated, true);
  assert.ok(res.body.accessToken);
  assert.ok(res.body.refreshToken);
  assert.notEqual(res.body.refreshToken, oldRefreshToken);
  assert.equal(res.cookies.token.value, res.body.accessToken);
  assert.equal(res.cookies.refreshToken.value, res.body.refreshToken);
});
