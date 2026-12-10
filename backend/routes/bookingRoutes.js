import express from 'express';
import {
  createBooking,
  getAllBookings,
  getHostelBookings,
  getMyBookings,
  getBookingById,
  updateBookingStatus,
  cancelBooking,
  rescheduleBooking,
  decideReschedule,
  updateRefund,
} from '../controllers/bookingController.js';
import {
  protect,
  authorize,
  ensureHostelAdminCanWrite,
} from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

// Specific routes first
router.get('/', authorize('superadmin'), getAllBookings);
router.get('/hostel', authorize('hosteladmin'), getHostelBookings);
router.get('/my', authorize('student'), getMyBookings);
router.post('/', authorize('student'), createBooking);

router.get('/:id', getBookingById);
router.patch(
  '/:id/status',
  authorize('hosteladmin', 'superadmin'),
  ensureHostelAdminCanWrite,
  updateBookingStatus
);
router.post('/:id/cancel', ensureHostelAdminCanWrite, cancelBooking);
router.post('/:id/reschedule', rescheduleBooking);
router.post('/:id/reschedule/:rescheduleId/decision', ensureHostelAdminCanWrite, decideReschedule);
router.patch('/:id/refund', authorize('hosteladmin', 'superadmin'), ensureHostelAdminCanWrite, updateRefund);

export default router;
