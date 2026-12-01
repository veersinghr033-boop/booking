import Booking from '../models/Booking.js';
import Room from '../models/Room.js';
import Hostel from '../models/Hostel.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { generateBookingId } from '../utils/bookingIdGenerator.js';
import { getOccupiedBedNumbers } from '../utils/bedAvailability.js';
import {
  ACTIVE_BOOKING_STATUSES,
  getAdminBookingTransitionError,
  getAdminBookingStatusNotificationMessage,
} from '../utils/bookingLifecycle.js';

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

    if (room.status === 'maintenance') {
      return res.status(400).json({ success: false, message: 'Room is currently under maintenance' });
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
    const diffTime = Math.abs(checkOut.getTime() - checkIn.getTime());
    const totalDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

    let pricePerBed = 0;
    if (totalDays >= 30) {
      // Monthly calculation with prorated remainder
      const months = Math.floor(totalDays / 30);
      const remDays = totalDays % 30;
      pricePerBed = (months * room.pricePerMonth) + (remDays * room.pricePerDay);
    } else {
      pricePerBed = totalDays * room.pricePerDay;
    }
    const totalAmount = pricePerBed * assignedBedNumbers.length;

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
    const allowed = ['Approved', 'Rejected', 'CheckedIn', 'Completed'];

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

    booking.status = status;
    if (status === 'Rejected') {
      booking.rejectionReason = normalizedRejectionReason;
    }
    if (status === 'CheckedIn') {
      booking.checkInActual = new Date();
    }
    if (status === 'Completed') {
      booking.checkOutActual = new Date();
    }

    const notificationMessage = getAdminBookingStatusNotificationMessage(
      booking.bookingId,
      status,
      normalizedRejectionReason,
    );

    await booking.save();

    await Notification.create({
      recipientId: booking.studentId,
      title: `Booking #${booking.bookingId} ${status}`,
      message: notificationMessage,
      type: 'booking',
      link: `/student/bookings`,
    });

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

    if (['CheckedIn', 'Completed', 'Cancelled'].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a booking that is already ${booking.status.toLowerCase()}`,
      });
    }

    booking.status = 'Cancelled';
    booking.cancellationReason = cancellationReason || 'Cancelled by user';
    await booking.save();

    // Notify other party
    const targetUserId = isStudent ? booking.hostelId.adminId : booking.studentId;
    await Notification.create({
      recipientId: targetUserId,
      title: `Booking #${booking.bookingId} Cancelled`,
      message: `Booking #${booking.bookingId} was cancelled. Reason: ${booking.cancellationReason}`,
      type: 'booking',
      link: isStudent ? '/hostel-admin/bookings' : '/student/bookings',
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
