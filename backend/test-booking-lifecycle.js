import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAdminTransitionBooking,
  getAdminBookingTransitionError,
  getAdminBookingStatusNotificationMessage,
} from './utils/bookingLifecycle.js';

test('a pending booking can be approved or rejected', () => {
  assert.equal(canAdminTransitionBooking('Pending', 'Approved'), true);
  assert.equal(canAdminTransitionBooking('Pending', 'Rejected'), true);
});

test('payment confirmation cannot be performed by an admin status update', () => {
  assert.equal(canAdminTransitionBooking('Pending', 'Confirmed'), false);
  assert.equal(canAdminTransitionBooking('Approved', 'Confirmed'), false);
});

test('check-in and checkout follow the confirmed booking lifecycle', () => {
  assert.equal(canAdminTransitionBooking('Confirmed', 'CheckedIn'), true);
  assert.equal(canAdminTransitionBooking('CheckedIn', 'Completed'), true);
  assert.equal(canAdminTransitionBooking('Confirmed', 'Completed'), false);
});

test('rejection requires a reason', () => {
  const pendingBooking = { status: 'Pending', paymentStatus: 'Pending' };
  assert.equal(
    getAdminBookingTransitionError(pendingBooking, 'Rejected', '  '),
    'A rejection reason is required',
  );
  assert.equal(getAdminBookingTransitionError(pendingBooking, 'Rejected', 'No beds'), null);
  assert.equal(
    getAdminBookingTransitionError(pendingBooking, 'Rejected', 42),
    'A rejection reason is required',
  );
});

test('approved booking notification does not require a rejection reason', () => {
  assert.equal(
    getAdminBookingStatusNotificationMessage('BK-123', 'Approved'),
    'Your booking #BK-123 has been approved. You can now complete payment to confirm your stay.',
  );
});

test('check-in requires paid confirmation', () => {
  const confirmedBooking = { status: 'Confirmed', paymentStatus: 'Pending' };
  assert.equal(
    getAdminBookingTransitionError(confirmedBooking, 'CheckedIn'),
    'Payment must be completed before check-in or checkout',
  );
  assert.equal(
    getAdminBookingTransitionError({ ...confirmedBooking, paymentStatus: 'Paid' }, 'CheckedIn'),
    null,
  );
});

test('legacy confirmed bookings with a check-in timestamp can be checked out', () => {
  const legacyCheckedInBooking = {
    status: 'Confirmed',
    paymentStatus: 'Paid',
    checkInActual: new Date(),
  };
  assert.equal(getAdminBookingTransitionError(legacyCheckedInBooking, 'Completed'), null);
});
