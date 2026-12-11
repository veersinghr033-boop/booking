import Booking from '../models/Booking.js';
import Room from '../models/Room.js';
import Hostel from '../models/Hostel.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { generateBookingId } from '../utils/bookingIdGenerator.js';
import { getOccupiedBedNumbers } from '../utils/bedAvailability.js';
import {
  calculateCalendarMonthPrice,
  countCalendarNights,
} from '../utils/calendarMonthPricing.js';
import {
  ACTIVE_BOOKING_STATUSES,
  appendStatusHistory,
  calculateCancellationCharge,
  getAdminBookingTransitionError,
  getAdminBookingStatusNotificationMessage,
} from '../utils/bookingLifecycle.js';
import { recalculateRoomOccupancy } from '../utils/bookingLifecycleService.js';
import { sendBookingEmail, resolveHostelSender } from '../utils/emailService.js';

// @desc    Create a new booking
// @route   POST /api/bookings
// @access  Private (Student)
export const createBooking = async (req, res, next) => {
  try {
    const {
      hostelId,
      roomId,
      checkInDate,
      checkOutDate,
      bedNumbers,
      bedNumber,
      studentDetails,
      notes,
    } = req.body;

    if (!hostelId || !roomId || !checkInDate || !checkOutDate) {
      return res.status(400).json({
        success: false,
        message: 'Hostel, room, check-in date, and check-out date are required',
      });
    }

    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (checkIn < today) {
      return res.status(400).json({
        success: false,
        message: 'Check-in date cannot be in the past',
      });
    }

    if (checkIn >= checkOut) {
      return res.status(400).json({
        success: false,
        message: 'Check-out date must be after check-in date',
      });
    }

    // Verify room
    const room = await Room.findById(roomId);
    if (!room || room.hostelId.toString() !== hostelId) {
      return res.status(404).json({ success: false, message: 'Room not found for this hostel' });
    }

    if (room.status !== 'available') {
      const message =
        room.status === 'occupied'
          ? 'Room is marked as fully occupied'
          : 'Room is currently under maintenance';
      return res.status(400).json({ success: false, message });
    }

    // Check availability for the selected bed across overlapping active bookings.
    const overlappingBookings = await Booking.find({
      roomId: room._id,
      status: { $in: ACTIVE_BOOKING_STATUSES },
      checkInDate: { $lt: checkOut },
      checkOutDate: { $gt: checkIn },
    });

    const bookedBedNumbers = getOccupiedBedNumbers(overlappingBookings, room.capacity);
    const bookedBedSet = new Set(bookedBedNumbers);
    const availableBedNumbers = Array.from({ length: room.capacity }, (_, index) => index + 1)
      .filter((number) => !bookedBedSet.has(number));
    const hasBedSelection = Array.isArray(bedNumbers) || bedNumber !== undefined;
    const requestedBedNumbers = Array.isArray(bedNumbers)
      ? bedNumbers.map(Number)
      : bedNumber === undefined || bedNumber === null || bedNumber === ''
      ? []
      : [Number(bedNumber)];

    if (
      hasBedSelection &&
      (requestedBedNumbers.length === 0 ||
        requestedBedNumbers.some(
          (number) => !Number.isInteger(number) || number < 1 || number > room.capacity
        ) ||
        new Set(requestedBedNumbers).size !== requestedBedNumbers.length)
    ) {
      return res.status(400).json({
        success: false,
        message: `Select unique bed numbers between 1 and ${room.capacity}`,
      });
    }

    if (availableBedNumbers.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Sorry! No beds are available in this room for the selected date range.',
      });
    }

    const assignedBedNumbers = hasBedSelection
      ? requestedBedNumbers
      : [availableBedNumbers[0]];
    const unavailableBedNumbers = assignedBedNumbers.filter(
      (number) => !availableBedNumbers.includes(number)
    );
    if (unavailableBedNumbers.length > 0) {
      return res.status(409).json({
        success: false,
        message: `Bed${unavailableBedNumbers.length === 1 ? '' : 's'} ${unavailableBedNumbers.join(', ')} already booked for those dates. Please choose available beds.`,
      });
    }

    // Calculate total days and total price
    const totalDays = Math.max(1, countCalendarNights(checkInDate, checkOutDate));

    const pricePerBed = calculateCalendarMonthPrice(room.pricePerMonth, checkInDate, totalDays);
    const totalAmount =
      Math.round((pricePerBed * assignedBedNumbers.length + Number.EPSILON) * 100) / 100;

    // Prepare student info
    const finalStudentDetails = {
      name: (studentDetails && studentDetails.name) || req.user.name,
      email: (studentDetails && studentDetails.email) || req.user.email,
      phone: (studentDetails && studentDetails.phone) || req.user.phone || 'N/A',
      college: (studentDetails && studentDetails.college) || req.user.college || '',
      idProofType: (studentDetails && studentDetails.idProofType) || 'College ID',
      idProofNumber: (studentDetails && studentDetails.idProofNumber) || '',
    };

    const bookingId = generateBookingId();

    const booking = await Booking.create({
      bookingId,
      studentId: req.user._id,
      hostelId,
      roomId,
      bedNumber: assignedBedNumbers[0],
      bedNumbers: assignedBedNumbers,
      checkInDate: checkIn,
      checkOutDate: checkOut,
      totalDays,
      totalAmount,
      status: 'Pending',
      paymentStatus: 'Pending',
      paymentDeadline: new Date(
        Date.now() + Number(process.env.PAYMENT_DEADLINE_MINUTES || 15) * 60 * 1000
      ),
      refundStatus: 'NotRequired',
      statusHistory: [{
        previousStatus: '',
        newStatus: 'Pending',
        changedBy: 'guest',
        reason: 'Booking request created',
        timestamp: new Date(),
      }],
      studentDetails: finalStudentDetails,
      notes: notes || '',
    });

    // Notify Hostel Admin
    const hostel = await Hostel.findById(hostelId);
    if (hostel) {
      await Notification.create({
        recipientId: hostel.adminId,
        title: 'New Booking Request',
        message: `New booking request #${bookingId} for Bed${assignedBedNumbers.length === 1 ? '' : 's'} ${assignedBedNumbers.join(', ')} in Room ${room.roomNumber}, received from ${finalStudentDetails.name}.`,
        type: 'booking',
        link: `/hostel-admin/bookings`,
      });
    }

    // Notify Student
    await Notification.create({
      recipientId: req.user._id,
      title: 'Booking Request Submitted',
      message: `Your booking request #${bookingId} for Bed${assignedBedNumbers.length === 1 ? '' : 's'} ${assignedBedNumbers.join(', ')} at ${hostel?.name || 'Hostel'} has been submitted and is pending confirmation.`,
      type: 'booking',
      link: `/student/bookings`,
    });

    await sendBookingEmail({
      to: finalStudentDetails.email,
      event: 'booking-requested',
      booking,
      hostel,
    });

    if (hostel) {
      const { hostelEmail } = await resolveHostelSender(booking, hostel);
      if (hostelEmail) {
        await sendBookingEmail({
          to: hostelEmail,
          event: 'hostel-new-booking',
          booking,
          hostel,
          replyTo: finalStudentDetails.email,
        });
      }
    }

    res.status(201).json({
      success: true,
      message: 'Booking request created successfully',
      booking,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all bookings (Super Admin)
// @route   GET /api/bookings
// @access  Private (Super Admin)
export const getAllBookings = async (req, res, next) => {
  try {
    const { status, paymentStatus, search, page = 1, limit = 20 } = req.query;

    const query = {};
    if (status && status !== 'all') query.status = status;
    if (paymentStatus && paymentStatus !== 'all') query.paymentStatus = paymentStatus;

    if (search) {
      query.$or = [
        { bookingId: { $regex: search, $options: 'i' } },
        { 'studentDetails.name': { $regex: search, $options: 'i' } },
        { 'studentDetails.email': { $regex: search, $options: 'i' } },
      ];
    }

    const total = await Booking.countDocuments(query);
    const bookings = await Booking.find(query)
      .populate('studentId', 'name email phone avatar')
      .populate('hostelId', 'name city address')
      .populate('roomId', 'roomNumber roomType floor')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      count: bookings.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: Number(page),
      bookings,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get bookings for Hostel Admin's hostel
// @route   GET /api/bookings/hostel
// @access  Private (Hostel Admin)
export const getHostelBookings = async (req, res, next) => {
  try {
    const hostel = await Hostel.findOne({ adminId: req.user._id });
    if (!hostel) {
      return res.status(200).json({ success: true, count: 0, bookings: [] });
    }

    const { status, paymentStatus, page = 1, limit = 50 } = req.query;
    const query = { hostelId: hostel._id };

    if (status && status !== 'all') query.status = status;
    if (paymentStatus && paymentStatus !== 'all') query.paymentStatus = paymentStatus;

    const total = await Booking.countDocuments(query);
    const bookings = await Booking.find(query)
      .populate('studentId', 'name email phone avatar college')
      .populate('roomId', 'roomNumber roomType floor pricePerMonth')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      count: bookings.length,
      total,
      bookings,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current student's bookings
// @route   GET /api/bookings/my
// @access  Private (Student)
export const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ studentId: req.user._id })
      .populate('hostelId', 'name city address images contactPhone contactEmail')
      .populate('roomId', 'roomNumber roomType amenities pricePerMonth')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get booking by ID
// @route   GET /api/bookings/:id
// @access  Private
export const getBookingById = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('studentId', 'name email phone avatar college')
      .populate('hostelId', 'name city address contactPhone contactEmail images')
      .populate('roomId');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    // Access check: Only student who booked, hostel admin of the hostel, or superadmin
    const isStudent = booking.studentId._id.toString() === req.user._id.toString();
    const isSuperAdmin = req.user.role === 'superadmin';
    const hostel = await Hostel.findById(booking.hostelId._id);
    const isHostelAdmin = hostel && hostel.adminId.toString() === req.user._id.toString();

    if (!isStudent && !isSuperAdmin && !isHostelAdmin) {
      return res.status(403).json({ success: false, message: 'Unauthorized access to this booking' });
    }

    res.status(200).json({
      success: true,
      booking,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update booking status (Approve / Reject / Check-in / Check-out)
// @route   PATCH /api/bookings/:id/status
// @access  Private (Hostel Admin / Super Admin)
export const updateBookingStatus = async (req, res, next) => {
  try {
    const { status, rejectionReason } = req.body;
    const normalizedRejectionReason =
      typeof rejectionReason === 'string' ? rejectionReason.trim() : '';
    const allowed = [
      'Approved',
      'Rejected',
      'CheckedIn',
      'InProgress',
      'CheckedOut',
      'Completed',
      'Cancelled',
      'NoShow',
      'Expired',
    ];

    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const booking = await Booking.findById(req.params.id).populate('hostelId');
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    // Authorization
    const isSuperAdmin = req.user.role === 'superadmin';
    const isHostelAdmin = booking.hostelId.adminId.toString() === req.user._id.toString();

    if (!isSuperAdmin && !isHostelAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to modify this booking' });
    }

    const transitionError = getAdminBookingTransitionError(
      booking,
      status,
      normalizedRejectionReason,
    );
    if (transitionError) {
      return res.status(400).json({
        success: false,
        message: transitionError,
      });
    }

    appendStatusHistory(
      booking,
      status,
      req.user.role === 'student' ? 'guest' : 'admin',
      normalizedRejectionReason || ''
    );
    booking.status = status;
    if (status === 'Rejected') {
      booking.rejectionReason = normalizedRejectionReason;
    }
    if (status === 'CheckedIn') {
      booking.checkInActual = new Date();
      booking.checkedInAt = new Date();
    }
    if (status === 'InProgress' && !booking.checkedInAt) {
      booking.checkedInAt = booking.checkInActual || new Date();
    }
    if (status === 'CheckedOut') {
      booking.checkOutActual = new Date();
      booking.checkedOutAt = new Date();
    }
    if (status === 'Completed') {
      booking.checkOutActual = new Date();
      booking.checkedOutAt = booking.checkedOutAt || new Date();
      booking.completedAt = new Date();
    }
    if (status === 'NoShow') {
      booking.noShowAt = new Date();
    }
    if (status === 'Cancelled') {
      booking.cancelledAt = new Date();
      booking.cancelledBy = req.user.role === 'student' ? 'guest' : 'admin';
      booking.cancellationReason = normalizedRejectionReason || 'Cancelled by admin';
      const charge = calculateCancellationCharge(booking);
      booking.cancellationCharge = charge;
      if (booking.paymentStatus === 'Paid') {
        booking.refundAmount = Math.max(0, booking.totalAmount - charge);
        booking.refundStatus = booking.refundAmount > 0 ? 'Pending' : 'NotRequired';
        booking.refundReason = 'Booking cancelled';
      }
    }

    const notificationMessage = getAdminBookingStatusNotificationMessage(
      booking.bookingId,
      status,
      normalizedRejectionReason,
    );

    await booking.save();
    await recalculateRoomOccupancy(booking.roomId);

    await Notification.create({
      recipientId: booking.studentId,
      title: `Booking #${booking.bookingId} ${status}`,
      message: notificationMessage,
      type: 'booking',
      link: `/student/bookings`,
    });

    const emailEvents = {
      Approved: 'booking-approved',
      Rejected: 'booking-rejected',
      Expired: 'booking-expired',
      NoShow: 'booking-no-show',
    };
    if (emailEvents[status]) {
      await sendBookingEmail({
        to: booking.studentDetails?.email,
        event: emailEvents[status],
        booking,
        reason: status === 'Rejected' ? normalizedRejectionReason : '',
      });
    }

    res.status(200).json({
      success: true,
      message: `Booking status updated to ${status}`,
      booking,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel booking (Student / Admin)
// @route   POST /api/bookings/:id/cancel
// @access  Private
export const cancelBooking = async (req, res, next) => {
  try {
    const { cancellationReason } = req.body;
    const booking = await Booking.findById(req.params.id).populate('hostelId');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const isStudent = booking.studentId.toString() === req.user._id.toString();
    const isSuperAdmin = req.user.role === 'superadmin';
    const isHostelAdmin = booking.hostelId.adminId.toString() === req.user._id.toString();

    if (!isStudent && !isSuperAdmin && !isHostelAdmin) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    if (['CheckedIn', 'InProgress', 'CheckedOut', 'Completed', 'Cancelled', 'NoShow', 'Expired'].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a booking that is already ${booking.status.toLowerCase()}`,
      });
    }

    appendStatusHistory(
      booking,
      'Cancelled',
      isStudent ? 'guest' : 'admin',
      cancellationReason || 'Cancelled by user'
    );
    booking.status = 'Cancelled';
    booking.cancellationReason = cancellationReason || 'Cancelled by user';
    booking.cancelledAt = new Date();
    booking.cancelledBy = isStudent ? 'guest' : 'admin';
    booking.cancellationCharge = calculateCancellationCharge(booking);
    if (booking.paymentStatus === 'Paid') {
      booking.refundAmount = Math.max(0, booking.totalAmount - booking.cancellationCharge);
      booking.refundStatus = booking.refundAmount > 0 ? 'Pending' : 'NotRequired';
      booking.refundReason = booking.cancellationReason;
    }
    await booking.save();
    await recalculateRoomOccupancy(booking.roomId);

    // Notify other party
    const targetUserId = isStudent ? booking.hostelId.adminId : booking.studentId;
    await Notification.create({
      recipientId: targetUserId,
      title: `Booking #${booking.bookingId} Cancelled`,
      message: `Booking #${booking.bookingId} was cancelled. Reason: ${booking.cancellationReason}`,
      type: 'booking',
      link: isStudent ? '/hostel-admin/bookings' : '/student/bookings',
    });

    await sendBookingEmail({
      to: booking.studentDetails?.email,
      event: 'booking-cancelled',
      booking,
      reason: booking.cancellationReason,
    });

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      booking,
    });
  } catch (error) {
    next(error);
  }
};

// @desc Request or approve booking reschedule
export const rescheduleBooking = async (req, res, next) => {
  try {
    const { checkInDate, checkOutDate, reason = '' } = req.body;
    const booking = await Booking.findById(req.params.id).populate('hostelId');
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const isStudent = booking.studentId.toString() === req.user._id.toString();
    const isSuperAdmin = req.user.role === 'superadmin';
    const isHostelAdmin = booking.hostelId.adminId.toString() === req.user._id.toString();
    if (!isStudent && !isSuperAdmin && !isHostelAdmin) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }
    if (!['Pending', 'Approved', 'Confirmed'].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: 'Only upcoming bookings can be rescheduled',
      });
    }

    const requestedCheckIn = new Date(checkInDate);
    const requestedCheckOut = new Date(checkOutDate);
    if (
      Number.isNaN(requestedCheckIn.getTime()) ||
      Number.isNaN(requestedCheckOut.getTime()) ||
      requestedCheckIn >= requestedCheckOut ||
      requestedCheckIn < new Date(new Date().setHours(0, 0, 0, 0))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Provide valid future check-in and check-out dates',
      });
    }

    const overlaps = await Booking.find({
      _id: { $ne: booking._id },
      roomId: booking.roomId,
      status: { $in: ACTIVE_BOOKING_STATUSES },
      checkInDate: { $lt: requestedCheckOut },
      checkOutDate: { $gt: requestedCheckIn },
    });
    const occupied = getOccupiedBedNumbers(overlaps, (await Room.findById(booking.roomId))?.capacity || 0);
    const bookingBeds = booking.bedNumbers?.length
      ? booking.bedNumbers
      : booking.bedNumber ? [booking.bedNumber] : [];
    if (bookingBeds.some((bedNumber) => occupied.includes(bedNumber))) {
      return res.status(409).json({
        success: false,
        message: 'The selected dates overlap another reservation',
      });
    }

    booking.rescheduleHistory = Array.isArray(booking.rescheduleHistory)
      ? booking.rescheduleHistory
      : [];
    booking.rescheduleHistory.push({
      previousCheckInDate: booking.checkInDate,
      previousCheckOutDate: booking.checkOutDate,
      requestedCheckInDate: requestedCheckIn,
      requestedCheckOutDate: requestedCheckOut,
      status: 'Pending',
      requestedBy: isStudent ? 'guest' : 'admin',
      reason: String(reason || '').trim(),
      requestedAt: new Date(),
    });
    await booking.save();

    const targetId = isStudent ? booking.hostelId.adminId : booking.studentId;
    await Notification.create({
      recipientId: targetId,
      title: `Reschedule Requested for #${booking.bookingId}`,
      message: `New dates requested: ${requestedCheckIn.toISOString().slice(0, 10)} to ${requestedCheckOut.toISOString().slice(0, 10)}.`,
      type: 'booking',
      link: isStudent ? '/hostel-admin/bookings' : '/student/bookings',
    });

    res.status(200).json({
      success: true,
      message: 'Reschedule request submitted',
      booking,
    });
  } catch (error) {
    next(error);
  }
};

export const decideReschedule = async (req, res, next) => {
  try {
    const { decision, reason = '' } = req.body;
    if (!['Approved', 'Rejected'].includes(decision)) {
      return res.status(400).json({ success: false, message: 'Decision must be Approved or Rejected' });
    }

    const booking = await Booking.findById(req.params.id).populate('hostelId');
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    const isSuperAdmin = req.user.role === 'superadmin';
    const isHostelAdmin = booking.hostelId.adminId.toString() === req.user._id.toString();
    if (!isSuperAdmin && !isHostelAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const request = booking.rescheduleHistory?.id(req.params.rescheduleId);
    if (!request || request.status !== 'Pending') {
      return res.status(404).json({ success: false, message: 'Pending reschedule request not found' });
    }

    request.status = decision;
    request.decidedBy = req.user._id;
    request.decisionReason = String(reason || '').trim();
    request.decidedAt = new Date();

    if (decision === 'Approved') {
      booking.checkInDate = request.requestedCheckInDate;
      booking.checkOutDate = request.requestedCheckOutDate;
      booking.totalDays = Math.max(
        1,
        countCalendarNights(request.requestedCheckInDate, request.requestedCheckOutDate)
      );
      appendStatusHistory(booking, booking.status, 'admin', 'Booking dates rescheduled');
    }
    await booking.save();

    await Notification.create({
      recipientId: booking.studentId,
      title: `Reschedule ${decision} for #${booking.bookingId}`,
      message: `Your reschedule request was ${decision.toLowerCase()}.${reason ? ` Reason: ${reason}` : ''}`,
      type: 'booking',
      link: '/student/bookings',
    });

    await sendBookingEmail({
      to: booking.studentDetails?.email,
      event: decision === 'Approved' ? 'reschedule-approved' : 'reschedule-rejected',
      booking,
      reason,
    });

    res.status(200).json({
      success: true,
      message: `Reschedule request ${decision.toLowerCase()}`,
      booking,
    });
  } catch (error) {
    next(error);
  }
};

export const updateRefund = async (req, res, next) => {
  try {
    const { refundStatus, refundAmount, refundReason, refundTransactionId } = req.body;
    const allowedStatuses = ['NotRequired', 'Pending', 'Processing', 'Refunded', 'Failed'];
    if (!allowedStatuses.includes(refundStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid refund status' });
    }

    const booking = await Booking.findById(req.params.id).populate('hostelId');
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    const isSuperAdmin = req.user.role === 'superadmin';
    const isHostelAdmin = booking.hostelId.adminId.toString() === req.user._id.toString();
    if (!isSuperAdmin && !isHostelAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (refundAmount !== undefined) {
      const amount = Number(refundAmount);
      if (!Number.isFinite(amount) || amount < 0 || amount > booking.totalAmount) {
        return res.status(400).json({
          success: false,
          message: 'Refund amount must be between 0 and the booking amount',
        });
      }
      booking.refundAmount = amount;
    }
    booking.refundStatus = refundStatus;
    if (refundReason !== undefined) booking.refundReason = String(refundReason).trim();
    if (refundTransactionId !== undefined) {
      booking.refundTransactionId = String(refundTransactionId).trim();
    }
    if (refundStatus === 'Refunded') {
      booking.paymentStatus = 'Refunded';
    }
    await booking.save();

    await Notification.create({
      recipientId: booking.studentId,
      title: `Refund ${refundStatus} for #${booking.bookingId}`,
      message: `Refund status is ${refundStatus}.${booking.refundAmount ? ` Amount: ₹${booking.refundAmount}.` : ''}`,
      type: 'payment',
      link: '/student/bookings',
    });

    res.status(200).json({
      success: true,
      message: 'Refund status updated',
      booking,
    });
  } catch (error) {
    next(error);
  }
};
