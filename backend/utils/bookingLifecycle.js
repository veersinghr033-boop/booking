export const ACTIVE_BOOKING_STATUSES = [
  'Pending',
  'Approved',
  'Confirmed',
  'CheckedIn',
  'InProgress',
];

const adminStatusTransitions = {
  Pending: ['Approved', 'Rejected', 'Cancelled', 'Expired'],
  Approved: ['Rejected', 'Cancelled', 'Expired'],
  Confirmed: ['CheckedIn', 'Cancelled', 'NoShow'],
  CheckedIn: ['InProgress', 'CheckedOut', 'Completed', 'NoShow', 'Expired'],
  InProgress: ['CheckedOut', 'Completed'],
  CheckedOut: ['Completed'],
};

export const canAdminTransitionBooking = (currentStatus, nextStatus) =>
  adminStatusTransitions[currentStatus]?.includes(nextStatus) ?? false;

export const appendStatusHistory = (booking, nextStatus, changedBy, reason = '') => {
  booking.statusHistory = Array.isArray(booking.statusHistory) ? booking.statusHistory : [];
  booking.statusHistory.push({
    previousStatus: booking.status,
    newStatus: nextStatus,
    changedBy,
    reason,
    timestamp: new Date(),
  });
};

export const calculateCancellationCharge = (booking, now = new Date()) => {
  if (!booking.checkInDate) return 0;
  const millisecondsUntilCheckIn = new Date(booking.checkInDate).getTime() - now.getTime();
  const hoursUntilCheckIn = millisecondsUntilCheckIn / (60 * 60 * 1000);

  let percentage = 1;
  if (hoursUntilCheckIn >= 24 * 7) percentage = 0.1;
  else if (hoursUntilCheckIn >= 24) percentage = 0.25;
  else if (hoursUntilCheckIn > 0) percentage = 0.5;

  return Math.round((booking.totalAmount * percentage + Number.EPSILON) * 100) / 100;
};

export const getAdminBookingTransitionError = (booking, nextStatus, rejectionReason) => {
  const isLegacyCheckedIn = booking.status === 'Confirmed' && Boolean(booking.checkInActual);
  const isLegacyCheckout = nextStatus === 'Completed' && isLegacyCheckedIn;
  const allowedDirectCancellation =
    nextStatus === 'Cancelled' &&
    ['Pending', 'Approved', 'Confirmed'].includes(booking.status);
  const allowedNoShow = nextStatus === 'NoShow' && booking.status === 'Confirmed';
  const allowedExpired = nextStatus === 'Expired' &&
    ['Pending', 'Approved', 'Confirmed'].includes(booking.status);
  const allowedDirectCheckout = nextStatus === 'CheckedOut' && booking.status === 'CheckedIn';

  if (
    !canAdminTransitionBooking(booking.status, nextStatus) &&
    !isLegacyCheckout &&
    !allowedDirectCancellation &&
    !allowedNoShow &&
    !allowedExpired &&
    !allowedDirectCheckout
  ) {
    return `Cannot change booking status from ${booking.status} to ${nextStatus}`;
  }

  if (
    nextStatus === 'Rejected' &&
    (typeof rejectionReason !== 'string' || !rejectionReason.trim())
  ) {
    return 'A rejection reason is required';
  }

  if (['CheckedIn', 'Completed'].includes(nextStatus) && booking.paymentStatus !== 'Paid') {
    return 'Payment must be completed before check-in or checkout';
  }

  if (nextStatus === 'CheckedIn') {
    if (!booking.checkInDate) {
      return 'Check-in date is missing';
    }

    const checkInDate = new Date(booking.checkInDate);
    if (Number.isNaN(checkInDate.getTime())) {
      return 'Check-in date is invalid';
    }
    if (new Date() < checkInDate) {
      return 'Check-in is not allowed before the scheduled check-in date';
    }
  }

  if (nextStatus === 'Completed') {
    if (!booking.checkOutDate) {
      return 'Check-out date is missing';
    }

    const checkOutDate = new Date(booking.checkOutDate);
    if (Number.isNaN(checkOutDate.getTime())) {
      return 'Check-out date is invalid';
    }
    if (new Date() < checkOutDate) {
      return 'Check-out is not allowed before the scheduled check-out date';
    }
  }

  return null;
};

export const getAdminBookingStatusNotificationMessage = (
  bookingId,
  status,
  rejectionReason = '',
) => {
  switch (status) {
    case 'Approved':
      return `Your booking #${bookingId} has been approved. You can now complete payment to confirm your stay.`;
    case 'Rejected':
      return `Your booking #${bookingId} was declined. Reason: ${rejectionReason}`;
    case 'CheckedIn':
      return `You have been checked in for booking #${bookingId}.`;
    case 'Completed':
      return `Your stay for booking #${bookingId} is complete. You can now submit a review.`;
    case 'InProgress':
      return `Your stay for booking #${bookingId} is now in progress.`;
    case 'CheckedOut':
      return `You have completed checkout for booking #${bookingId}.`;
    case 'Cancelled':
      return `Booking #${bookingId} has been cancelled.`;
    case 'NoShow':
      return `Booking #${bookingId} has been marked as No Show.`;
    case 'Expired':
      return `Booking #${bookingId} has expired because payment was not completed before the deadline.`;
    default:
      throw new Error(`Unsupported admin booking status: ${status}`);
  }
};
