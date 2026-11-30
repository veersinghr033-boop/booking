import express from 'express';
import {
  getUsers,
  getUserById,
  createHostelAdmin,
  updateUser,
  deleteUser,
  toggleUserStatus,
} from '../controllers/userController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.use(authorize('superadmin'));

router.get('/', getUsers);
router.post('/hostel-admin', createHostelAdmin);
router.get('/:id', getUserById);
router.put('/:id', updateUser);
router.delete('/:id', deleteUser);
router.patch('/:id/toggle-status', toggleUserStatus);

export default router;
