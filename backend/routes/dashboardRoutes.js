import express from 'express';
import {
  getSuperAdminStats,
  getHostelAdminStats,
  getStudentStats,
} from '../controllers/dashboardController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/superadmin', authorize('superadmin'), getSuperAdminStats);
router.get('/hosteladmin', authorize('hosteladmin'), getHostelAdminStats);
router.get('/student', authorize('student'), getStudentStats);

export default router;
