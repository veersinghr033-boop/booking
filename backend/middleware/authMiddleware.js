import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Hostel from '../models/Hostel.js';

export const protect = async (req, res, next) => {
  let token = null;

  // Check Bearer token in headers first
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  } 
  // Then check cookies
  else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. Please log in to proceed.',
    });
  }

  try {
    const secret = process.env.JWT_SECRET || 'fallback_secret_for_hostel_dev_2026';
    const decoded = jwt.verify(token, secret);

    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User session has expired or user no longer exists.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact support.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Role '${req.user ? req.user.role : 'unauthenticated'}' is not authorized to access this resource.`,
      });
    }
    next();
  };
};

export const ensureHostelAdminCanWrite = async (req, res, next) => {
  if (req.user?.role !== 'hosteladmin') return next();

  try {
    const hostel = await Hostel.findOne({ adminId: req.user._id }).select(
      'status rejectionReason'
    );

    if (hostel?.status === 'rejected') {
      return res.status(403).json({
        success: false,
        message: 'Your hostel was rejected. Your dashboard is read-only.',
        rejectionReason: hostel.rejectionReason,
      });
    }

    return next();
  } catch (error) {
    return next(error);
  }
};
