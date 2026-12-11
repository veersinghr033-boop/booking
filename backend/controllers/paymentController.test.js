import test from 'node:test';
import assert from 'node:assert/strict';
import Booking from '../models/Booking.js';
import Notification from '../models/Notification.js';
import Payment from '../models/Payment.js';
import { verifyRazorpayPayment } from './paymentController.js';

const createResponse = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test('verifyRazorpayPayment selects the payment matching the submitted order when retries exist', async (t) => {
  const previousSecret = process.env.RAZORPAY_KEY_SECRET;
  process.env.RAZORPAY_KEY_SECRET = 'sample-test-secret';
  t.after(() => {
    if (previousSecret === undefined) delete process.env.RAZORPAY_KEY_SECRET;
    else process.env.RAZORPAY_KEY_SECRET = previousSecret;
  });

  const booking = {
    _id: 'booking-id',
    studentId: 'student-id',
    status: 'Approved',
    paymentStatus: 'Unpaid',
    refundStatus: '',
    hostelId: { adminId: 'admin-id' },
    studentDetails: { name: 'Student', email: '' },
    statusHistory: [],
    async save() {},
  };
  const payments = [
    { bookingId: booking._id, studentId: booking.studentId, razorpayOrderId: 'order-old' },
    {
      bookingId: booking._id,
      studentId: booking.studentId,
      razorpayOrderId: 'order-current',
      async save() {},
    },
  ];
  let paymentQuery;

  t.mock.method(Booking, 'findById', () => ({
    populate: async () => booking,
  }));
  t.mock.method(Payment, 'findOne', async (query) => {
    paymentQuery = query;
    return payments.find((payment) =>
      Object.entries(query).every(([key, value]) => payment[key] === value)
    ) || null;
  });
  t.mock.method(Notification, 'create', async () => ({}));

  const response = createResponse();
  await verifyRazorpayPayment(
    {
      body: {
        bookingId: booking._id,
        razorpay_order_id: 'order-current',
        razorpay_payment_id: 'payment-id',
      },
      user: { _id: booking.studentId },
    },
    response,
    (error) => {
      throw error;
    }
  );

  assert.equal(response.statusCode, 200);
  assert.equal(paymentQuery.razorpayOrderId, 'order-current');
  assert.equal(response.body.payment.razorpayPaymentId, 'payment-id');
  assert.equal(booking.paymentStatus, 'Paid');
  assert.equal(booking.status, 'Confirmed');
});
