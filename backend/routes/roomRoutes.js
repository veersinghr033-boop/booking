import express from 'express';
import {
  getRoomsByHostel,
  getRoomById,
  checkRoomAvailability,
  createRoom,
  updateRoom,
  deleteRoom,
  uploadRoomImages,
} from '../controllers/roomController.js';
import {
  protect,
  authorize,
  ensureHostelAdminCanWrite,
} from '../middleware/authMiddleware.js';
import { upload } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// Public routes
router.get('/hostel/:hostelId', getRoomsByHostel);
router.get('/:id', getRoomById);
router.get('/:id/check-availability', checkRoomAvailability);

// Protected routes (Hostel Admin & Super Admin)
router.post(
  '/',
  protect,
  authorize('hosteladmin', 'superadmin'),
  ensureHostelAdminCanWrite,
  createRoom
);
router.put(
  '/:id',
  protect,
  authorize('hosteladmin', 'superadmin'),
  ensureHostelAdminCanWrite,
  updateRoom
);
router.delete(
  '/:id',
  protect,
  authorize('hosteladmin', 'superadmin'),
  ensureHostelAdminCanWrite,
  deleteRoom
);
router.post(
  '/:id/images',
  protect,
  authorize('hosteladmin', 'superadmin'),
  ensureHostelAdminCanWrite,
  upload.array('images', 6),
  uploadRoomImages
);

export default router;
