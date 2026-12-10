import crypto from 'node:crypto';

export const createPasswordResetToken = (now = new Date()) => {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashPasswordResetToken(token);
  const expiresAt = new Date(now.getTime() + 30 * 60 * 1000);
  return { token, tokenHash, expiresAt };
};

export const hashPasswordResetToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');
