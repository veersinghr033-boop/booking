import Review from '../models/Review.js';
import Hostel from '../models/Hostel.js';
import Booking from '../models/Booking.js';

// @desc    Get reviews for a hostel
// @route   GET /api/reviews/hostel/:hostelId
// @access  Public
export const getReviewsByHostel = async (req, res, next) => {
  try {
    const reviews = await Review.find({ hostelId: req.params.hostelId })
      .populate('studentId', 'name avatar college')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: reviews.length,
      reviews,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add review
// @route   POST /api/reviews
// @access  Private (Student)
export const addReview = async (req, res, next) => {
  try {
    const { hostelId, rating, comment } = req.body;

    if (!hostelId || !rating || !comment) {
      return res.status(400).json({
        success: false,
        message: 'Hostel ID, rating (1-5), and review comment are required',
      });
    }

    // Check if student has completed or confirmed booking at this hostel
    const hasBooking = await Booking.findOne({
      hostelId,
      studentId: req.user._id,
      status: { $in: ['Confirmed', 'Completed'] },
    });

    if (!hasBooking) {
      return res.status(403).json({
        success: false,
        message: 'Only students who have booked or stayed at this hostel can leave a review',
      });
    }

    // Check duplicate review
    const existing = await Review.findOne({ hostelId, studentId: req.user._id });
    if (existing) {
      existing.rating = Number(rating);
      existing.comment = comment;
      await existing.save();

      // Recalculate hostel average
      await updateHostelRating(hostelId);

      return res.status(200).json({
        success: true,
        message: 'Your review was updated successfully',
        review: existing,
      });
    }

    const review = await Review.create({
      hostelId,
      studentId: req.user._id,
      bookingId: hasBooking._id,
      rating: Number(rating),
      comment,
    });

    await updateHostelRating(hostelId);

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      review,
    });
  } catch (error) {
    next(error);
  }
};

// Helper to recalculate hostel rating
async function updateHostelRating(hostelId) {
  const reviews = await Review.find({ hostelId });
  if (reviews.length === 0) {
    await Hostel.findByIdAndUpdate(hostelId, { rating: 0, numReviews: 0 });
    return;
  }

  const avg = reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length;
  await Hostel.findByIdAndUpdate(hostelId, {
    rating: Number(avg.toFixed(1)),
    numReviews: reviews.length,
  });
}

// @desc    Delete review
// @route   DELETE /api/reviews/:id
// @access  Private
export const deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }

    const isAuthor = review.studentId.toString() === req.user._id.toString();
    const isSuperAdmin = req.user.role === 'superadmin';

    if (!isAuthor && !isSuperAdmin) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    const hostelId = review.hostelId;
    await Review.findByIdAndDelete(req.params.id);
    await updateHostelRating(hostelId);

    res.status(200).json({
      success: true,
      message: 'Review deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
