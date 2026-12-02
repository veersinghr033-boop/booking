import mongoose from 'mongoose';

export const READ_NOTIFICATION_TTL_MS = 5 * 60 * 60 * 1000;

const notificationSchema = new mongoose.Schema(
  {
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['booking', 'payment', 'hostel', 'system'],
      default: 'system',
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
    },
    link: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index(
  { readAt: 1 },
  { expireAfterSeconds: READ_NOTIFICATION_TTL_MS / 1000 }
);

export default mongoose.model('Notification', notificationSchema);
