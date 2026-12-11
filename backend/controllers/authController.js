import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Hostel from '../models/Hostel.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashRefreshToken,
  getRefreshTokenExpiryDate,
  setAuthCookies,
  clearAuthCookies,
} from '../utils/generateToken.js';
import { createPasswordResetToken, hashPasswordResetToken } from '../utils/passwordResetToken.js';
import { sendPasswordResetEmail } from '../utils/emailService.js';
import { resolveClientUrl } from '../utils/clientUrl.js';
import { processUploadedFile } from '../middleware/uploadMiddleware.js';

const MAX_ACTIVE_REFRESH_TOKENS = 5;
const FORGOT_PASSWORD_MESSAGE =
  'If an account exists for that email, password reset instructions have been sent.';

const buildUserPayload = async (user) => {
  let hostel = null;
  if (user.role === 'hosteladmin') {
    hostel = await Hostel.findOne({ adminId: user._id });
  }

  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    avatar: user.avatar,
    college: user.college,
    address: user.address,
    emergencyContact: user.emergencyContact,
    hostelId: hostel ? hostel._id : user.hostelId,
    hostel,
    createdAt: user.createdAt,
  };
};

const rotateFromRefreshToken = async (res, incomingRefreshToken) => {
  if (!incomingRefreshToken || typeof incomingRefreshToken !== 'string') {
    return { errorStatus: 401, message: 'Refresh token is missing. Please log in again.' };
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(incomingRefreshToken);
  } catch (err) {
    clearAuthCookies(res);
    return { errorStatus: 401, message: 'Invalid or expired refresh token. Please log in again.' };
  }

  const user = await User.findById(decoded.id).select('+refreshTokens');
  if (!user) {
    clearAuthCookies(res);
    return { errorStatus: 401, message: 'User no longer exists.' };
  }

  if (!user.isActive) {
    clearAuthCookies(res);
    return { errorStatus: 403, message: 'This account has been deactivated.' };
  }

  const incomingHash = hashRefreshToken(incomingRefreshToken);
  const now = new Date();
  const storedToken = (user.refreshTokens || []).find(
    (entry) => entry.tokenHash === incomingHash && entry.expiresAt > now
  );

  if (!storedToken) {
    clearAuthCookies(res);
    return {
      errorStatus: 401,
      message: 'Refresh token has been revoked or expired. Please log in again.',
    };
  }

  const { accessToken, refreshToken } = await issueSessionTokens(
    res,
    user,
    incomingHash
  );

  return { user, accessToken, refreshToken };
};

const issueSessionTokens = async (res, user, replaceTokenHash = null) => {
  const accessToken = generateAccessToken(user._id, user.role);
  const refreshToken = generateRefreshToken(user._id, user.role);
  const now = new Date();

  const activeTokens = (user.refreshTokens || []).filter(
    (entry) =>
      entry.expiresAt > now &&
      (!replaceTokenHash || entry.tokenHash !== replaceTokenHash)
  );

  activeTokens.push({
    tokenHash: hashRefreshToken(refreshToken),
    expiresAt: getRefreshTokenExpiryDate(),
  });

  user.refreshTokens = activeTokens.slice(-MAX_ACTIVE_REFRESH_TOKENS);
  await user.save({ validateBeforeSave: false });

  setAuthCookies(res, accessToken, refreshToken);
  return { accessToken, refreshToken };
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const register = async (req, res, next) => {
  try {
    const { name, email, password, phone, role, college, address } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required fields',
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email already exists',
      });
    }

    // Role restrictions: Prevent self-registering as superadmin
    let assignedRole = 'student';
    if (role === 'hosteladmin') {
      assignedRole = 'hosteladmin';
    }

    const user = await User.create({
      name,
      email,
      password,
      phone: phone || '',
      role: assignedRole,
      college: college || '',
      address: address || '',
    });

    const { accessToken, refreshToken } = await issueSessionTokens(res, user);

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      token: accessToken,
      accessToken,
      refreshToken,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatar: user.avatar,
        college: user.college,
        hostelId: user.hostelId,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password',
      });
    }

    const user = await User.findOne({ email }).select('+password +refreshTokens');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'This account has been deactivated. Please contact support.',
      });
    }

    const { accessToken, refreshToken } = await issueSessionTokens(res, user);

    // If hostel admin, also find their hostel
    let hostel = null;
    if (user.role === 'hosteladmin') {
      hostel = await Hostel.findOne({ adminId: user._id });
    }

    res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      token: accessToken,
      accessToken,
      refreshToken,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatar: user.avatar,
        college: user.college,
        hostelId: hostel ? hostel._id : user.hostelId,
        hostel,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Request password reset instructions
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = async (req, res, next) => {
  try {
    const email = typeof req.body?.email === 'string'
      ? req.body.email.trim().toLowerCase()
      : '';
    if (email) {
      const user = await User.findOne({ email });
      if (user) {
        const { token, tokenHash, expiresAt } = createPasswordResetToken();
        const updateResult = await User.updateOne(
          { _id: user._id },
          {
            $set: {
              passwordResetTokenHash: tokenHash,
              passwordResetExpires: expiresAt,
            },
          }
        );
        if (updateResult.matchedCount > 0) {
          const clientUrl = resolveClientUrl(req);
          const resetUrl = `${clientUrl}/reset-password?token=${encodeURIComponent(token)}`;
          await sendPasswordResetEmail({ to: user.email, resetUrl });
        }
      }
    }

    return res.status(200).json({ success: true, message: FORGOT_PASSWORD_MESSAGE });
  } catch (error) {
    return next(error);
  }
};

// @desc    Reset password using one-time reset token
// @route   POST /api/auth/reset-password
// @access  Public
export const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body || {};
    if (typeof token !== 'string' || !token || typeof password !== 'string' || !password) {
      return res.status(400).json({
        success: false,
        message: 'A reset token and new password are required',
      });
    }
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const updateResult = await User.updateOne(
      {
        passwordResetTokenHash: hashPasswordResetToken(token),
        passwordResetExpires: { $gt: new Date() },
      },
      {
        $set: {
          password: passwordHash,
          refreshTokens: [],
        },
        $unset: {
          passwordResetTokenHash: 1,
          passwordResetExpires: 1,
        },
      },
      { runValidators: true }
    );

    if (updateResult.matchedCount === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired password reset token',
      });
    }

    clearAuthCookies(res);
    return res.status(200).json({
      success: true,
      message: 'Password reset successfully. Please sign in with your new password.',
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Rotate refresh token & issue new access token
// @route   POST /api/auth/refresh
// @access  Public (requires valid refresh token)
export const refreshAccessToken = async (req, res, next) => {
  try {
    const incomingRefreshToken =
      req.cookies?.refreshToken || req.body?.refreshToken;

    const result = await rotateFromRefreshToken(res, incomingRefreshToken);
    if (result.errorStatus) {
      return res.status(result.errorStatus).json({
        success: false,
        message: result.message,
      });
    }

    res.status(200).json({
      success: true,
      token: result.accessToken,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Restore or verify active session (re-stores removed access token from refresh token)
// @route   GET /api/auth/session
// @access  Public
export const getSession = async (req, res, next) => {
  try {
    const bearerToken =
      req.headers.authorization && req.headers.authorization.startsWith('Bearer ')
        ? req.headers.authorization.split(' ')[1]
        : null;
    const cookieAccessToken = req.cookies?.token || null;
    const refreshCandidate =
      req.cookies?.refreshToken ||
      (typeof req.headers['x-refresh-token'] === 'string'
        ? req.headers['x-refresh-token']
        : null);

    // If access-token cookie was deleted while refresh cookie exists, or access token is missing/expired,
    // rotate from refresh token so both cookies & client storage are updated.
    if ((!cookieAccessToken && refreshCandidate) || (!bearerToken && !cookieAccessToken && refreshCandidate)) {
      const refreshed = await rotateFromRefreshToken(res, refreshCandidate);
      if (!refreshed.errorStatus) {
        return res.status(200).json({
          success: true,
          authenticated: true,
          token: refreshed.accessToken,
          accessToken: refreshed.accessToken,
          refreshToken: refreshed.refreshToken,
          user: await buildUserPayload(refreshed.user),
        });
      }
    }

    const activeAccessToken = bearerToken || cookieAccessToken;
    if (activeAccessToken) {
      try {
        const decoded = verifyAccessToken(activeAccessToken);
        const user = await User.findById(decoded.id);
        if (user && user.isActive) {
          return res.status(200).json({
            success: true,
            authenticated: true,
            token: activeAccessToken,
            accessToken: activeAccessToken,
            user: await buildUserPayload(user),
          });
        }
      } catch (err) {
        // Fall through to refresh token attempt if access token expired
      }
    }

    if (refreshCandidate) {
      const refreshed = await rotateFromRefreshToken(res, refreshCandidate);
      if (!refreshed.errorStatus) {
        return res.status(200).json({
          success: true,
          authenticated: true,
          token: refreshed.accessToken,
          accessToken: refreshed.accessToken,
          refreshToken: refreshed.refreshToken,
          user: await buildUserPayload(refreshed.user),
        });
      }
    }

    return res.status(200).json({
      success: true,
      authenticated: false,
      user: null,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Logout user & revoke refresh token
// @route   POST /api/auth/logout
// @access  Public
export const logout = async (req, res, next) => {
  try {
    const incomingRefreshToken =
      req.cookies?.refreshToken || req.body?.refreshToken;

    if (incomingRefreshToken && typeof incomingRefreshToken === 'string') {
      const tokenHash = hashRefreshToken(incomingRefreshToken);
      await User.updateOne(
        { 'refreshTokens.tokenHash': tokenHash },
        { $pull: { refreshTokens: { tokenHash } } }
      );
    }

    clearAuthCookies(res);

    res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    let hostel = null;
    if (user.role === 'hosteladmin') {
      hostel = await Hostel.findOne({ adminId: user._id });
    }

    res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatar: user.avatar,
        college: user.college,
        address: user.address,
        emergencyContact: user.emergencyContact,
        hostelId: hostel ? hostel._id : user.hostelId,
        hostel,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, college, address, emergencyContact } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (name) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (college !== undefined) user.college = college;
    if (address !== undefined) user.address = address;
    if (emergencyContact) {
      user.emergencyContact = typeof emergencyContact === 'string'
        ? JSON.parse(emergencyContact)
        : emergencyContact;
    }

    if (req.file) {
      const avatarUrl = await processUploadedFile(req.file, req);
      if (avatarUrl) user.avatar = avatarUrl;
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Change password & rotate session tokens
// @route   PUT /api/auth/change-password
// @access  Private
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current and new password are required',
      });
    }

    const user = await User.findById(req.user._id).select('+password +refreshTokens');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Incorrect current password',
      });
    }

    user.password = newPassword;
    user.refreshTokens = [];
    const { accessToken, refreshToken } = await issueSessionTokens(res, user);

    res.status(200).json({
      success: true,
      message: 'Password changed successfully',
      token: accessToken,
      accessToken,
      refreshToken,
    });
  } catch (error) {
    next(error);
  }
};
