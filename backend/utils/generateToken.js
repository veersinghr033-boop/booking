import crypto from 'crypto';
import jwt from 'jsonwebtoken';

const DEFAULT_ACCESS_SECRET = 'fallback_secret_for_hostel_dev_2026';
const ACCESS_COOKIE_MAX_AGE_MS = 15 * 60 * 1000;
const REFRESH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export const getAccessTokenSecret = () =>
  process.env.JWT_SECRET || DEFAULT_ACCESS_SECRET;

export const getRefreshTokenSecret = () =>
  process.env.JWT_REFRESH_SECRET || `${getAccessTokenSecret()}_refresh`;

export const generateAccessToken = (userId, role) => {
  return jwt.sign({ id: userId, role, type: 'access' }, getAccessTokenSecret(), {
    expiresIn: process.env.JWT_ACCESS_EXPIRE || process.env.JWT_EXPIRE || '15m',
  });
};

export const generateRefreshToken = (userId, role) => {
  return jwt.sign(
    { id: userId, role, type: 'refresh', jti: crypto.randomUUID() },
    getRefreshTokenSecret(),
    {
      expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d',
    }
  );
};

export const verifyAccessToken = (token) => {
  const decoded = jwt.verify(token, getAccessTokenSecret());
  if (typeof decoded === 'string' || decoded.type === 'refresh') {
    throw new Error('Invalid access token');
  }
  return decoded;
};

export const verifyRefreshToken = (token) => {
  const decoded = jwt.verify(token, getRefreshTokenSecret());
  if (typeof decoded === 'string' || decoded.type !== 'refresh') {
    throw new Error('Invalid refresh token');
  }
  return decoded;
};

export const hashRefreshToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

export const getRefreshTokenExpiryDate = () =>
  new Date(Date.now() + REFRESH_COOKIE_MAX_AGE_MS);

const getCookieOptions = (maxAge) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  ...(maxAge !== undefined ? { maxAge } : {}),
});

export const setAccessCookie = (res, accessToken) => {
  if (!res || !accessToken) return;
  res.cookie('token', accessToken, getCookieOptions(ACCESS_COOKIE_MAX_AGE_MS));
};

export const setAuthCookies = (res, accessToken, refreshToken) => {
  if (!res) return;

  setAccessCookie(res, accessToken);
  if (refreshToken) {
    res.cookie('refreshToken', refreshToken, getCookieOptions(REFRESH_COOKIE_MAX_AGE_MS));
  }
};

export const clearAuthCookies = (res) => {
  if (!res) return;

  const expiredOptions = { ...getCookieOptions(), expires: new Date(0) };
  res.cookie('token', '', expiredOptions);
  res.cookie('refreshToken', '', expiredOptions);
};

export const generateToken = (res, userId, role) => {
  const accessToken = generateAccessToken(userId, role);
  const refreshToken = generateRefreshToken(userId, role);
  setAuthCookies(res, accessToken, refreshToken);
  return accessToken;
};
