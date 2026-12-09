import express from 'express';
import {
  register,
  login,
  refreshAccessToken,
  getSession,
  logout,
  getMe,
  updateProfile,
  changePassword,
} from '../controllers/authController.js';
import { protect, ensureHostelAdminCanWrite } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/refresh', refreshAccessToken);
router.get('/session', getSession);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.put('/profile', protect, ensureHostelAdminCanWrite, upload.single('avatar'), updateProfile);
router.put('/change-password', protect, changePassword);

export default router;
