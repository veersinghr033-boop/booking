import express from 'express';
import {
  register,
  login,
  forgotPassword,
  resetPassword,
  refreshAccessToken,
  getSession,
  logout,
  getMe,
  updateProfile,
  changePassword,
} from '../controllers/authController.js';
import { protect, ensureHostelAdminCanWrite } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/uploadMiddleware.js';
import { createIpRateLimit } from '../middleware/ipRateLimit.js';

const router = express.Router();
const forgotPasswordRateLimit = createIpRateLimit({ limit: 5, windowMs: 15 * 60 * 1000 });
const resetPasswordRateLimit = createIpRateLimit({ limit: 5, windowMs: 15 * 60 * 1000 });

router.post('/register', register);
router.post('/login', login);
router.post('/forgot-password', forgotPasswordRateLimit, forgotPassword);
router.post('/reset-password', resetPasswordRateLimit, resetPassword);
router.post('/refresh', refreshAccessToken);
router.get('/session', getSession);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.put('/profile', protect, ensureHostelAdminCanWrite, upload.single('avatar'), updateProfile);
router.put('/change-password', protect, changePassword);

export default router;
