export const ACTIVE_BOOKING_STATUSES = ['Pending', 'Approved', 'Confirmed', 'CheckedIn'];

const adminStatusTransitions = {
  Pending: ['Approved', 'Rejected'],
  Confirmed: ['CheckedIn'],
  CheckedIn: ['Completed'],
};

export const canAdminTransitionBooking = (currentStatus, nextStatus) =>
  adminStatusTransitions[currentStatus]?.includes(nextStatus) ?? false;

export const getAdminBookingTransitionError = (booking, nextStatus, rejectionReason) => {
  const isLegacyCheckedIn = booking.status === 'Confirmed' && Boolean(booking.checkInActual);
  const isLegacyCheckout = nextStatus === 'Completed' && isLegacyCheckedIn;

  if (!canAdminTransitionBooking(booking.status, nextStatus) && !isLegacyCheckout) {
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
    default:
      throw new Error(`Unsupported admin booking status: ${status}`);
  }
};
