import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { forgotPassword, resetPassword } from './authController.js';
import { hashPasswordResetToken } from '../utils/passwordResetToken.js';

const createResponse = () => ({
  statusCode: 200,
  body: null,
  cookies: {},
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
  cookie(name, value, options) {
    this.cookies[name] = { value, options };
    return this;
  },
});

const callResetPassword = async (token, password = 'newpass123') => {
  const response = createResponse();
  await resetPassword(
    { body: { token, password } },
    response,
    (error) => {
      throw error;
    }
  );
  return response;
};

test('resetPassword accepts a valid token, hashes the password, clears the token and revokes sessions', async (t) => {
  const token = 'valid-one-time-token';
  let updateFilter;
  let updateDocument;
  t.mock.method(User, 'updateOne', async (filter, update) => {
    updateFilter = filter;
    updateDocument = update;
    return { matchedCount: 1 };
  });

  const response = await callResetPassword(token);

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.success, true);
  assert.equal(updateFilter.passwordResetTokenHash, hashPasswordResetToken(token));
  assert.ok(updateFilter.passwordResetExpires.$gt instanceof Date);
  assert.deepEqual(updateDocument.$set.refreshTokens, []);
  assert.equal(updateDocument.$unset.passwordResetTokenHash, 1);
  assert.equal(updateDocument.$unset.passwordResetExpires, 1);
  assert.equal(await bcrypt.compare('newpass123', updateDocument.$set.password), true);
  assert.equal(JSON.stringify(response.body).includes(token), false);
  assert.equal(response.cookies.refreshToken.value, '');
});

test('resetPassword rejects an expired token', async (t) => {
  const token = 'expired-one-time-token';
  const expiresAt = new Date(Date.now() - 1000);
  t.mock.method(User, 'updateOne', async (filter) => {
    assert.equal(filter.passwordResetTokenHash, hashPasswordResetToken(token));
    assert.ok(expiresAt <= filter.passwordResetExpires.$gt);
    return { matchedCount: 0 };
  });

  const response = await callResetPassword(token);
  assert.equal(response.statusCode, 400);
  assert.equal(response.body.message, 'Invalid or expired password reset token');
});

test('resetPassword rejects a reused token', async (t) => {
  t.mock.method(User, 'updateOne', async () => ({ matchedCount: 0 }));

  const response = await callResetPassword('already-used-token');
  assert.equal(response.statusCode, 400);
  assert.equal(response.body.message, 'Invalid or expired password reset token');
});

test('forgotPassword returns the same generic success when the email is unknown', async (t) => {
  let updateAttempted = false;
  t.mock.method(User, 'findOne', async () => null);
  t.mock.method(User, 'updateOne', async () => {
    updateAttempted = true;
    return { matchedCount: 0 };
  });
  const response = createResponse();

  await forgotPassword(
    { body: { email: 'unknown@example.com' } },
    response,
    (error) => {
      throw error;
    }
  );

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body, {
    success: true,
    message: 'If an account exists for that email, password reset instructions have been sent.',
  });
  assert.equal(updateAttempted, false);
});
