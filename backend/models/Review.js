import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    hostelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hostel',
      required: true,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
    },
    rating: {
      type: Number,
      required: [true, 'Please provide a rating between 1 and 5'],
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      required: [true, 'Please write your review feedback'],
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent multiple reviews by same student for same hostel
reviewSchema.index({ hostelId: 1, studentId: 1 }, { unique: true });

export default mongoose.model('Review', reviewSchema);
