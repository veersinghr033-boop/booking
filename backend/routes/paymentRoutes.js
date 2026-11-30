import express from 'express';
import {
  createRazorpayOrder,
  verifyRazorpayPayment,
  getPaymentHistory,
  getReceipt,
} from '../controllers/paymentController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.post('/create-order', authorize('student'), createRazorpayOrder);
router.post('/verify', authorize('student'), verifyRazorpayPayment);
router.get('/', getPaymentHistory);
router.get('/receipt/:id', getReceipt);

export default router;
