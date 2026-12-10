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
  assert.equal(canAdminTransitionBooking('CheckedIn', 'InProgress'), true);
  assert.equal(canAdminTransitionBooking('InProgress', 'CheckedOut'), true);
  assert.equal(canAdminTransitionBooking('CheckedOut', 'Completed'), true);
  assert.equal(canAdminTransitionBooking('Confirmed', 'Completed'), false);
});

test('cancellation expiration and no-show transitions are validated', () => {
  assert.equal(canAdminTransitionBooking('Pending', 'Cancelled'), true);
  assert.equal(canAdminTransitionBooking('Approved', 'Cancelled'), true);
  assert.equal(canAdminTransitionBooking('Confirmed', 'Cancelled'), true);
  assert.equal(canAdminTransitionBooking('Confirmed', 'NoShow'), true);
  assert.equal(canAdminTransitionBooking('Approved', 'Expired'), true);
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
    'Check-in date is missing',
  );
});

test('legacy confirmed bookings with a check-in timestamp can be checked out', () => {
  const legacyCheckedInBooking = {
    status: 'Confirmed',
    paymentStatus: 'Paid',
    checkInActual: new Date(),
    checkOutDate: new Date(Date.now() - 24 * 60 * 60 * 1000),
  };
  assert.equal(getAdminBookingTransitionError(legacyCheckedInBooking, 'Completed'), null);
});

test('check-in and checkout are blocked before their scheduled dates', () => {
  const futureCheckIn = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const futureCheckOut = new Date(Date.now() + 48 * 60 * 60 * 1000);
  const booking = {
    status: 'Confirmed',
    paymentStatus: 'Paid',
    checkInDate: futureCheckIn,
  };

  assert.equal(
    getAdminBookingTransitionError(booking, 'CheckedIn'),
    'Check-in is not allowed before the scheduled check-in date',
  );

  const checkedInBooking = {
    status: 'CheckedIn',
    paymentStatus: 'Paid',
    checkOutDate: futureCheckOut,
  };
  assert.equal(
    getAdminBookingTransitionError(checkedInBooking, 'Completed'),
    'Check-out is not allowed before the scheduled check-out date',
  );
});
