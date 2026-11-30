import crypto from 'crypto';

export const generateBookingId = () => {
  const randomStr = crypto.randomBytes(3).toString('hex').toUpperCase();
  const year = new Date().getFullYear();
  return `HST-BK-${year}-${randomStr}`;
};

export const generateTransactionId = () => {
  const randomStr = crypto.randomBytes(4).toString('hex').toUpperCase();
  const year = new Date().getFullYear();
  return `TXN-${year}-${randomStr}`;
};

export const generateReceiptNumber = () => {
  const randomNum = Math.floor(100000 + Math.random() * 900000);
  const year = new Date().getFullYear();
  return `RCP-${year}-${randomNum}`;
};
