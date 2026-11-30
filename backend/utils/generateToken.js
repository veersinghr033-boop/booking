import jwt from 'jsonwebtoken';

export const generateToken = (res, userId, role) => {
  const secret = process.env.JWT_SECRET || 'fallback_secret_for_hostel_dev_2026';
  const token = jwt.sign({ id: userId, role }, secret, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });

  // Set HTTP-only Cookie
  if (res) {
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });
  }

  return token;
};
