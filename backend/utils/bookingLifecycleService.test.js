import test from 'node:test';
import assert from 'node:assert/strict';
import Booking from '../models/Booking.js';
import { sendPaymentDeadlineReminders } from './bookingLifecycleService.js';

const withoutSmtpSettings = (t) => {
  const keys = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'EMAIL_FROM'];
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  for (const key of keys) delete process.env[key];
  t.after(() => {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  });
};

test('payment deadline reminder is atomically claimed and emailed at most once', async (t) => {
  withoutSmtpSettings(t);
  const fallbackLogs = [];
  t.mock.method(console, 'info', (...args) => fallbackLogs.push(args));

  const booking = {
    _id: 'booking-id',
    bookingId: 'HST-BK-TEST',
    studentDetails: { email: 'student@example.com' },
    checkInDate: new Date('2027-01-01T00:00:00Z'),
    checkOutDate: new Date('2027-01-03T00:00:00Z'),
    paymentDeadline: new Date(Date.now() + 60 * 60 * 1000),
  };
  let alreadyClaimed = false;
  t.mock.method(Booking, 'find', async (query) => {
    assert.equal(query.reminderSentAt, null);
    assert.ok(query.paymentDeadline.$lte instanceof Date);
    return [booking];
  });
  t.mock.method(Booking, 'findOneAndUpdate', async (query, update) => {
    assert.equal(query._id, booking._id);
    assert.equal(query.reminderSentAt, null);
    assert.ok(update.$set.reminderSentAt instanceof Date);
    if (alreadyClaimed) return null;
    alreadyClaimed = true;
    return booking;
  });

  assert.equal(await sendPaymentDeadlineReminders(), 1);
  assert.equal(await sendPaymentDeadlineReminders(), 0);
  assert.equal(fallbackLogs.length, 1);
  assert.match(JSON.stringify(fallbackLogs[0]), /payment deadline/i);
});
