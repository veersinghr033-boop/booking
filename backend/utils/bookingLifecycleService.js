import Booking from '../models/Booking.js';
import Room from '../models/Room.js';
import Notification from '../models/Notification.js';
import { ACTIVE_BOOKING_STATUSES, appendStatusHistory } from './bookingLifecycle.js';
import { getOccupiedBedNumbers } from './bedAvailability.js';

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
    appendStatusHistory(booking, 'Expired', 'system', 'Payment deadline exceeded');
    booking.status = 'Expired';
    await booking.save();
    await recalculateRoomOccupancy(booking.roomId);
    await Notification.create({
      recipientId: booking.studentId,
      title: `Booking #${booking.bookingId} Expired`,
      message: `Your booking expired because payment was not completed before the deadline.`,
      type: 'booking',
      link: '/student/bookings',
    });
  }

  return bookings.length;
};

export const markExpiredNoShows = async () => {
  const now = new Date();
  const graceMinutes = Number(process.env.CHECK_IN_GRACE_MINUTES || 120);
  const bookings = await Booking.find({
    status: 'Confirmed',
    paymentStatus: 'Paid',
  });

  let count = 0;
  for (const booking of bookings) {
    if (!booking.checkInDate) continue;
    const noShowDeadline = new Date(
      new Date(booking.checkInDate).getTime() + graceMinutes * 60 * 1000
    );
    if (now < noShowDeadline) continue;

    appendStatusHistory(booking, 'NoShow', 'system', 'Guest did not check in within the grace period');
    booking.status = 'NoShow';
    booking.noShowAt = now;
    await booking.save();
    await recalculateRoomOccupancy(booking.roomId);
    await Notification.create({
      recipientId: booking.studentId,
      title: `Booking #${booking.bookingId} marked No Show`,
      message: `Your booking was marked as No Show after the check-in grace period ended.`,
      type: 'booking',
      link: '/student/bookings',
    });
    count += 1;
  }

  return count;
};
