import test from 'node:test';
import assert from 'node:assert/strict';
import { sendPasswordResetEmail } from './emailService.js';

test('password reset email fallback never logs the reset token', async (t) => {
  const keys = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'EMAIL_FROM'];
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  for (const key of keys) delete process.env[key];
  t.after(() => {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  });

  const logs = [];
  t.mock.method(console, 'info', (...args) => logs.push(args));
  const token = 'reset-token-must-not-be-logged';
  const resetUrl = `https://hostelhub.example/reset-password?token=${token}`;

  await sendPasswordResetEmail({ to: 'student@example.com', resetUrl });

  const output = JSON.stringify(logs);
  assert.equal(output.includes(token), false);
  assert.match(output, /REDACTED/);
});
