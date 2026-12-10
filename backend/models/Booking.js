import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    bookingId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    hostelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hostel',
      required: true,
      index: true,
    },
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
      index: true,
    },
    bedNumber: {
      type: Number,
      min: 1,
      default: null,
    },
    bedNumbers: {
      type: [Number],
      default: [],
    },
    checkInDate: {
      type: Date,
      required: [true, 'Please provide check-in date'],
    },
    checkOutDate: {
      type: Date,
      required: [true, 'Please provide check-out date'],
    },
    totalDays: {
      type: Number,
      required: true,
      min: 1,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: [
        'Pending',
        'Approved',
        'Confirmed',
        'CheckedIn',
        'InProgress',
        'CheckedOut',
        'Rejected',
        'Cancelled',
        'NoShow',
        'Expired',
        'Completed',
      ],
      default: 'Pending',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Paid', 'Failed', 'Refunded'],
      default: 'Pending',
      index: true,
    },
    studentDetails: {
      name: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, required: true },
      college: { type: String, default: '' },
      idProofType: { type: String, default: 'College ID' },
      idProofNumber: { type: String, default: '' },
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    cancellationReason: {
      type: String,
      default: '',
    },
    paymentDeadline: {
      type: Date,
      default: null,
      index: true,
    },
    reminderSentAt: {
      type: Date,
      default: null,
    },
    checkedInAt: {
      type: Date,
      default: null,
    },
    checkedOutAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancelledBy: {
      type: String,
      enum: ['guest', 'admin', 'system', ''],
      default: '',
    },
    cancellationCharge: {
      type: Number,
      default: 0,
      min: 0,
    },
    noShowAt: {
      type: Date,
      default: null,
    },
    refundStatus: {
      type: String,
      enum: ['NotRequired', 'Pending', 'Processing', 'Refunded', 'Failed'],
      default: 'NotRequired',
      index: true,
    },
    refundAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    refundReason: {
      type: String,
      default: '',
    },
    refundTransactionId: {
      type: String,
      default: '',
    },
    rescheduleHistory: [{
      previousCheckInDate: { type: Date, required: true },
      previousCheckOutDate: { type: Date, required: true },
      requestedCheckInDate: { type: Date, required: true },
      requestedCheckOutDate: { type: Date, required: true },
      status: {
        type: String,
        enum: ['Pending', 'Approved', 'Rejected'],
        default: 'Pending',
      },
      requestedBy: { type: String, enum: ['guest', 'admin'], required: true },
      decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      reason: { type: String, default: '' },
      decisionReason: { type: String, default: '' },
      requestedAt: { type: Date, default: Date.now },
      decidedAt: { type: Date, default: null },
    }],
    statusHistory: [{
      previousStatus: { type: String, default: '' },
      newStatus: { type: String, required: true },
      changedBy: { type: String, enum: ['guest', 'admin', 'system'], required: true },
      reason: { type: String, default: '' },
      timestamp: { type: Date, default: Date.now },
    }],
    checkInActual: {
      type: Date,
      default: null,
    },
    checkOutActual: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Booking', bookingSchema);
