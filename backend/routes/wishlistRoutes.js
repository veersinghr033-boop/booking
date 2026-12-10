import express from 'express';
import {
  addToWishlist,
  getWishlist,
  removeFromWishlist,
} from '../controllers/wishlistController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorize('student'));
router.get('/', getWishlist);
router.post('/:hostelId', addToWishlist);
router.delete('/:hostelId', removeFromWishlist);

export default router;
