import User from '../models/User.js';
import Hostel from '../models/Hostel.js';
import {
  generateAccessToken,
  setAccessCookie,
  verifyAccessToken,
} from '../utils/generateToken.js';

export const protect = async (req, res, next) => {
  const bearerToken =
    req.headers.authorization && req.headers.authorization.startsWith('Bearer ')
      ? req.headers.authorization.split(' ')[1]
      : null;
  const cookieToken = req.cookies?.token || null;
  const token = bearerToken || cookieToken;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. Please log in to proceed.',
    });
  }

  try {
    const decoded = verifyAccessToken(token);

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

    // If the access-token cookie was removed/expired while a refresh cookie is still present,
    // re-store and update the access-token cookie immediately.
    if (!cookieToken && req.cookies?.refreshToken) {
      const updatedAccessToken = generateAccessToken(user._id, user.role);
      setAccessCookie(res, updatedAccessToken);
      res.setHeader('X-New-Access-Token', updatedAccessToken);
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
