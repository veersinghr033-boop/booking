import express from 'express';
import {
  createBooking,
  getAllBookings,
  getHostelBookings,
  getMyBookings,
  getBookingById,
  updateBookingStatus,
  cancelBooking,
} from '../controllers/bookingController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

// Specific routes first
router.get('/', authorize('superadmin'), getAllBookings);
router.get('/hostel', authorize('hosteladmin'), getHostelBookings);
router.get('/my', authorize('student'), getMyBookings);
router.post('/', authorize('student'), createBooking);

router.get('/:id', getBookingById);
router.patch('/:id/status', authorize('hosteladmin', 'superadmin'), updateBookingStatus);
router.post('/:id/cancel', cancelBooking);

export default router;
