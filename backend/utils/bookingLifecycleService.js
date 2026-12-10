import Booking from '../models/Booking.js';
import Room from '../models/Room.js';
import Notification from '../models/Notification.js';
import { ACTIVE_BOOKING_STATUSES } from './bookingLifecycle.js';
import { getOccupiedBedNumbers } from './bedAvailability.js';
import { sendBookingEmail } from './emailService.js';

export const recalculateRoomOccupancy = async (roomId) => {
  if (!roomId) return;

  const room = await Room.findById(roomId);
  if (!room) return;

  const now = new Date();
  const activeBookings = await Booking.find({
    roomId: room._id,
    status: { $in: ACTIVE_BOOKING_STATUSES },
    checkInDate: { $lte: now },
    checkOutDate: { $gt: now },
  });

  const occupiedBedNumbers = getOccupiedBedNumbers(activeBookings, room.capacity);
  room.occupiedBeds = occupiedBedNumbers.length;
  room.status =
    room.status === 'maintenance'
      ? 'maintenance'
      : occupiedBedNumbers.length >= room.capacity
      ? 'occupied'
      : 'available';
  await room.save();
};

export const expireUnpaidBookings = async () => {
  const now = new Date();
  const bookings = await Booking.find({
    status: { $in: ['Pending', 'Approved', 'Confirmed'] },
    paymentStatus: { $ne: 'Paid' },
    paymentDeadline: { $ne: null, $lte: now },
  });

  for (const booking of bookings) {
    const updated = await Booking.updateOne(
      {
        _id: booking._id,
        status: { $in: ['Pending', 'Approved', 'Confirmed'] },
        paymentStatus: { $ne: 'Paid' },
        paymentDeadline: { $ne: null, $lte: now },
      },
      {
        $set: { status: 'Expired' },
        $push: {
          statusHistory: {
            previousStatus: booking.status,
            newStatus: 'Expired',
            changedBy: 'system',
            reason: 'Payment deadline exceeded',
            timestamp: now,
          },
        },
      }
    );
    if (updated.matchedCount === 0) continue;

    await recalculateRoomOccupancy(booking.roomId);
    await Notification.create({
      recipientId: booking.studentId,
      title: `Booking #${booking.bookingId} Expired`,
      message: `Your booking expired because payment was not completed before the deadline.`,
      type: 'booking',
      link: '/student/bookings',
    });
    await sendBookingEmail({
      to: booking.studentDetails?.email,
      event: 'booking-expired',
      booking,
    });
  }

  return bookings.length;
};

export const markExpiredNoShows = async () => {
  const now = new Date();
  const graceMinutes = Number(process.env.CHECK_IN_GRACE_MINUTES || 120);
  const bookings = await Booking.find({ status: 'Confirmed', paymentStatus: 'Paid' });

  let count = 0;
  for (const booking of bookings) {
    if (!booking.checkInDate) continue;
    const noShowDeadline = new Date(
      new Date(booking.checkInDate).getTime() + graceMinutes * 60 * 1000
    );
    if (now < noShowDeadline) continue;

    const updated = await Booking.updateOne(
      {
        _id: booking._id,
        status: 'Confirmed',
        paymentStatus: 'Paid',
        checkInDate: { $lte: new Date(now.getTime() - graceMinutes * 60 * 1000) },
      },
      {
        $set: { status: 'NoShow', noShowAt: now },
        $push: {
          statusHistory: {
            previousStatus: 'Confirmed',
            newStatus: 'NoShow',
            changedBy: 'system',
            reason: 'Guest did not check in within the grace period',
            timestamp: now,
          },
        },
      }
    );
    if (updated.matchedCount === 0) continue;

    await recalculateRoomOccupancy(booking.roomId);
    await Notification.create({
      recipientId: booking.studentId,
      title: `Booking #${booking.bookingId} marked No Show`,
      message: `Your booking was marked as No Show after the check-in grace period ended.`,
      type: 'booking',
      link: '/student/bookings',
    });
    await sendBookingEmail({
      to: booking.studentDetails?.email,
      event: 'booking-no-show',
      booking,
    });
    count += 1;
  }

  return count;
};

export const sendPaymentDeadlineReminders = async () => {
  const now = new Date();
  const reminderWindowEnd = new Date(now.getTime() + 6 * 60 * 60 * 1000);
  const candidates = await Booking.find({
    status: { $in: ['Approved', 'Confirmed'] },
    paymentStatus: { $ne: 'Paid' },
    paymentDeadline: { $gt: now, $lte: reminderWindowEnd },
    reminderSentAt: null,
  });

  let count = 0;
  for (const booking of candidates) {
    const claimedBooking = await Booking.findOneAndUpdate(
      {
        _id: booking._id,
        status: { $in: ['Approved', 'Confirmed'] },
        paymentStatus: { $ne: 'Paid' },
        paymentDeadline: { $gt: now, $lte: reminderWindowEnd },
        reminderSentAt: null,
      },
      { $set: { reminderSentAt: now } },
      { new: true }
    );
    if (!claimedBooking) continue;

    await sendBookingEmail({
      to: claimedBooking.studentDetails?.email,
      event: 'payment-deadline-reminder',
      booking: claimedBooking,
    });
    count += 1;
  }

  return count;
};
