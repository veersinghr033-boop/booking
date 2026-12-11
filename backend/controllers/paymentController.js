import crypto from 'crypto';
import Payment from '../models/Payment.js';
import Booking from '../models/Booking.js';
import Hostel from '../models/Hostel.js';
import Notification from '../models/Notification.js';
import { getRazorpayInstance } from '../config/razorpay.js';
import { generateTransactionId, generateReceiptNumber } from '../utils/bookingIdGenerator.js';
import { appendStatusHistory } from '../utils/bookingLifecycle.js';
import { sendBookingEmail } from '../utils/emailService.js';

// @desc    Create Razorpay Order for a booking
// @route   POST /api/payments/create-order
// @access  Private (Student)
export const createRazorpayOrder = async (req, res, next) => {
  try {
    const { bookingId } = req.body;

    const booking = await Booking.findById(bookingId).populate('hostelId');
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.studentId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized access to this booking' });
    }

    if (booking.paymentStatus === 'Paid') {
      return res.status(400).json({ success: false, message: 'This booking has already been paid for' });
    }

    if (booking.paymentDeadline && new Date() > new Date(booking.paymentDeadline)) {
      if (booking.status !== 'Expired') {
        const now = new Date();
        const updateResult = await Booking.updateOne(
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
        if (updateResult.matchedCount > 0) {
          await Notification.create({
            recipientId: booking.studentId,
            title: `Booking #${booking.bookingId} Expired`,
            message: 'Your booking expired because payment was not completed before the deadline.',
            type: 'booking',
            link: '/student/bookings',
          });
          await sendBookingEmail({
            to: booking.studentDetails?.email,
            event: 'booking-expired',
            booking,
          });
        }
      }
      return res.status(400).json({
        success: false,
        message: 'Payment deadline has expired',
      });
    }

    if (!['Approved', 'Confirmed'].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: 'Payment is available only after the hostel admin approves the booking',
      });
    }

    const amountInPaise = Math.round(booking.totalAmount * 100);
    const receipt = `order_rcpt_${booking._id.toString().slice(-8)}`;

    const razorpay = getRazorpayInstance();
    let orderData = null;

    if (razorpay) {
      try {
        orderData = await razorpay.orders.create({
          amount: amountInPaise,
          currency: 'INR',
          receipt,
          notes: {
            bookingId: booking.bookingId,
            hostelName: booking.hostelId.name,
          },
        });
      } catch (rzpErr) {
        console.warn('Razorpay order creation with live keys failed, using test simulator:', rzpErr.message);
      }
    }

    // Fallback/Test simulated order if Razorpay credentials not active
    if (!orderData) {
      orderData = {
        id: `order_mock_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
        entity: 'order',
        amount: amountInPaise,
        amount_paid: 0,
        amount_due: amountInPaise,
        currency: 'INR',
        receipt,
        status: 'created',
        mockMode: true,
      };
    }

    // Create or update pending payment record
    const transactionId = generateTransactionId();
    const receiptNumber = generateReceiptNumber();

    let payment = await Payment.findOne({ bookingId: booking._id, status: 'Pending' });
    if (!payment) {
      payment = await Payment.create({
        transactionId,
        bookingId: booking._id,
        studentId: req.user._id,
        hostelId: booking.hostelId._id,
        amount: booking.totalAmount,
        currency: 'INR',
        razorpayOrderId: orderData.id,
        status: 'Pending',
        receiptNumber,
      });
    } else {
      payment.razorpayOrderId = orderData.id;
      await payment.save();
    }

    res.status(200).json({
      success: true,
      order: orderData,
      keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_simulated_key',
      amount: booking.totalAmount,
      currency: 'INR',
      bookingId: booking._id,
      bookingCode: booking.bookingId,
      hostelName: booking.hostelId.name,
      paymentId: payment._id,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify Razorpay Payment
// @route   POST /api/payments/verify
// @access  Private (Student)
export const verifyRazorpayPayment = async (req, res, next) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      bookingId,
      paymentMethod = 'Razorpay Online',
    } = req.body;

    const booking = await Booking.findById(bookingId).populate('hostelId');
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.studentId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized access to this booking' });
    }

    if (booking.paymentStatus === 'Paid') {
      return res.status(400).json({ success: false, message: 'This booking has already been paid for' });
    }

    if (!['Approved', 'Confirmed'].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: 'Payment is available only after the hostel admin approves the booking',
      });
    }

    // Verify signature if real Razorpay keys are configured
    const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;
    const isMock = !razorpayKeySecret || razorpayKeySecret.includes('sample');

    if (!isMock) {
      const generatedSignature = crypto
        .createHmac('sha256', razorpayKeySecret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

      if (generatedSignature !== razorpay_signature) {
        return res.status(400).json({
          success: false,
          message: 'Payment verification failed: Invalid transaction signature.',
        });
      }
    }

    // Verify that the payment was initialized for this booking and student.
    if (typeof razorpay_order_id !== 'string' || !razorpay_order_id.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Payment order does not match this booking',
      });
    }

    const payment = await Payment.findOne({
      bookingId: booking._id,
      studentId: req.user._id,
      razorpayOrderId: razorpay_order_id,
    });
    if (!payment) {
      const initializedPayment = await Payment.exists({
        bookingId: booking._id,
        studentId: req.user._id,
      });
      return res.status(400).json({
        success: false,
        message: initializedPayment
          ? 'Payment order does not match this booking'
          : 'Create a payment order before verifying payment',
      });
    }

    payment.razorpayPaymentId = razorpay_payment_id || `pay_${Date.now()}`;
    payment.razorpaySignature = razorpay_signature || 'mock_verified_signature';
    payment.paymentMethod = paymentMethod;
    payment.status = 'Paid';
    payment.paidAt = new Date();
    await payment.save();

    // Update booking status
    booking.paymentStatus = 'Paid';
    booking.refundStatus = 'NotRequired';
    if (booking.status === 'Approved') {
      appendStatusHistory(booking, 'Confirmed', 'system', 'Payment completed');
      booking.status = 'Confirmed';
    }
    await booking.save();

    // Create notifications
    await Notification.create({
      recipientId: req.user._id,
      title: 'Payment Successful',
      message: `Your payment of ₹${booking.totalAmount} for Booking #${booking.bookingId} has been confirmed. Receipt: ${payment.receiptNumber}.`,
      type: 'payment',
      link: `/student/bookings`,
    });

    await Notification.create({
      recipientId: booking.hostelId.adminId,
      title: 'Payment Received',
      message: `Received ₹${booking.totalAmount} for Booking #${booking.bookingId} (${booking.studentDetails.name}).`,
      type: 'payment',
      link: `/hostel-admin/bookings`,
    });

    await sendBookingEmail({
      to: booking.studentDetails?.email,
      event: 'payment-confirmed',
      booking,
    });

    res.status(200).json({
      success: true,
      message: 'Payment verified and captured successfully',
      payment,
      booking,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get payment history
// @route   GET /api/payments
// @access  Private
export const getPaymentHistory = async (req, res, next) => {
  try {
    const query = {};

    if (req.user.role === 'student') {
      query.studentId = req.user._id;
    } else if (req.user.role === 'hosteladmin') {
      const hostel = await Hostel.findOne({ adminId: req.user._id });
      if (hostel) {
        query.hostelId = hostel._id;
      } else {
        return res.status(200).json({ success: true, count: 0, payments: [] });
      }
    }
    // superadmin sees all

    const payments = await Payment.find(query)
      .populate('studentId', 'name email phone avatar')
      .populate('hostelId', 'name city address')
      .populate('bookingId', 'bookingId checkInDate checkOutDate totalDays status')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: payments.length,
      payments,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get receipt details by payment ID or booking ID
// @route   GET /api/payments/receipt/:id
// @access  Private
export const getReceipt = async (req, res, next) => {
  try {
    let payment = await Payment.findById(req.params.id)
      .populate('studentId', 'name email phone college address')
      .populate('hostelId', 'name city address contactPhone contactEmail')
      .populate({
        path: 'bookingId',
        populate: { path: 'roomId', select: 'roomNumber roomType floor' },
      });

    if (!payment) {
      payment = await Payment.findOne({ bookingId: req.params.id })
        .populate('studentId', 'name email phone college address')
        .populate('hostelId', 'name city address contactPhone contactEmail')
        .populate({
          path: 'bookingId',
          populate: { path: 'roomId', select: 'roomNumber roomType floor' },
        });
    }

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Receipt / Payment record not found' });
    }

    res.status(200).json({
      success: true,
      receipt: payment,
    });
  } catch (error) {
    next(error);
  }
};
