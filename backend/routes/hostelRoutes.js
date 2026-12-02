import express from 'express';
import {
  getAllHostels,
  getHostelCities,
  getHostelsForAdmin,
  getHostelById,
  createHostel,
  updateHostel,
  uploadHostelImages,
  updateHostelStatus,
  deleteHostel,
  getMyHostel,
} from '../controllers/hostelController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// Public routes
router.get('/cities', getHostelCities);
router.get('/', getAllHostels);

// Protected routes (Specific routes must precede :id)
router.get('/admin/all', protect, authorize('superadmin'), getHostelsForAdmin);
router.get('/my/hostel', protect, authorize('hosteladmin'), getMyHostel);
router.get('/:id', getHostelById);

router.post('/', protect, authorize('hosteladmin', 'superadmin'), createHostel);
router.put('/:id', protect, authorize('hosteladmin', 'superadmin'), updateHostel);
router.post(
  '/:id/images',
  protect,
  authorize('hosteladmin', 'superadmin'),
  upload.array('images', 8),
  uploadHostelImages
);

// Superadmin specific
router.patch('/:id/status', protect, authorize('superadmin'), updateHostelStatus);
router.delete('/:id', protect, authorize('superadmin'), deleteHostel);

export default router;
