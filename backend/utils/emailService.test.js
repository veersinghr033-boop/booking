import test from 'node:test';
import assert from 'node:assert/strict';
import nodemailer from 'nodemailer';
import Hostel from '../models/Hostel.js';
import User from '../models/User.js';
import { sendBookingEmail, sendPasswordResetEmail } from './emailService.js';

const setEnv = (t, overrides) => {
  const keys = [
    'SMTP_HOST',
    'SMTP_PORT',
    'SMTP_USER',
    'SMTP_PASS',
    'EMAIL_FROM',
    'SMTP_ALLOW_CUSTOM_FROM',
  ];
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  for (const key of keys) {
    if (overrides[key] === undefined) delete process.env[key];
    else process.env[key] = overrides[key];
  }
  t.after(() => {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  });
};

test('password reset email fallback never logs the reset token', async (t) => {
  setEnv(t, {});

  const logs = [];
  t.mock.method(console, 'info', (...args) => logs.push(args));
  const token = 'reset-token-must-not-be-logged';
  const resetUrl = `https://hostelhub.example/reset-password?token=${token}`;

  await sendPasswordResetEmail({ to: 'student@example.com', resetUrl });

  const output = JSON.stringify(logs);
  assert.equal(output.includes(token), false);
  assert.match(output, /REDACTED/);
});

test('sendBookingEmail sends via verified EMAIL_FROM with hostel display name and Reply-To by default', async (t) => {
  setEnv(t, {
    SMTP_HOST: 'smtp.example.com',
    SMTP_PORT: '587',
    SMTP_USER: 'smtp-user',
    SMTP_PASS: 'smtp-pass',
    EMAIL_FROM: 'verified@hostelhub.com',
  });

  const sentPayloads = [];
  t.mock.method(nodemailer, 'createTransport', () => ({
    async sendMail(payload) {
      sentPayloads.push(payload);
      return { messageId: 'ok' };
    },
  }));

  await sendBookingEmail({
    to: 'student@example.com',
    event: 'booking-requested',
    booking: {
      bookingId: 'HST-BK-1001',
      checkInDate: new Date('2027-01-01T00:00:00Z'),
      checkOutDate: new Date('2027-01-05T00:00:00Z'),
      hostelId: {
        _id: 'hostel-1',
        name: 'Skyline Elite Living',
        contactEmail: 'contact@skylineelite.com',
      },
    },
  });

  assert.equal(sentPayloads.length, 1);
  assert.equal(sentPayloads[0].from, '"Skyline Elite Living" <verified@hostelhub.com>');
  assert.equal(sentPayloads[0].replyTo, 'contact@skylineelite.com');
  assert.equal(sentPayloads[0].to, 'student@example.com');
  assert.match(sentPayloads[0].subject, /HST-BK-1001/);
});

test('sendBookingEmail uses custom hostel From when SMTP_ALLOW_CUSTOM_FROM=true and retries with EMAIL_FROM if rejected', async (t) => {
  setEnv(t, {
    SMTP_HOST: 'smtp.example.com',
    SMTP_PORT: '587',
    SMTP_USER: 'smtp-user',
    SMTP_PASS: 'smtp-pass',
    EMAIL_FROM: 'verified@hostelhub.com',
    SMTP_ALLOW_CUSTOM_FROM: 'true',
  });

  t.mock.method(Hostel, 'findById', () => ({
    select: () => ({
      populate: async () => ({
        name: 'Greenwood Residency',
        contactEmail: '',
        adminId: { email: 'warden@greenwood.com' },
      }),
    }),
  }));
  t.mock.method(User, 'findById', () => ({
    select: async () => null,
  }));

  const attemptedFroms = [];
  t.mock.method(nodemailer, 'createTransport', () => ({
    async sendMail(payload) {
      attemptedFroms.push({ from: payload.from, replyTo: payload.replyTo });
      if (attemptedFroms.length === 1) {
        throw new Error('Sender address rejected');
      }
      return { messageId: 'fallback-ok' };
    },
  }));

  await sendBookingEmail({
    to: 'student@example.com',
    event: 'payment-confirmed',
    booking: {
      bookingId: 'HST-BK-1002',
      checkInDate: new Date('2027-02-01T00:00:00Z'),
      checkOutDate: new Date('2027-02-10T00:00:00Z'),
      hostelId: 'hostel-2',
    },
  });

  assert.equal(attemptedFroms.length, 2);
  assert.deepEqual(attemptedFroms[0], {
    from: '"Greenwood Residency" <warden@greenwood.com>',
    replyTo: 'warden@greenwood.com',
  });
  assert.deepEqual(attemptedFroms[1], {
    from: '"Greenwood Residency" <verified@hostelhub.com>',
    replyTo: 'warden@greenwood.com',
  });
});
