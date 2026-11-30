import express from 'express';
import {
  getReviewsByHostel,
  addReview,
  deleteReview,
} from '../controllers/reviewController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/hostel/:hostelId', getReviewsByHostel);
router.post('/', protect, authorize('student'), addReview);
router.delete('/:id', protect, deleteReview);

export default router;
