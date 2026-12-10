import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { createServer } from 'node:http';
import { Server as SocketIOServer } from 'socket.io';

import { connectDB } from './config/db.js';
import { seedData } from './seed.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import User from './models/User.js';
import { verifyAccessToken } from './utils/generateToken.js';
import { emitRealtimeUpdate, setRealtimeServer } from './utils/realtime.js';

import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import hostelRoutes from './routes/hostelRoutes.js';
import roomRoutes from './routes/roomRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import wishlistRoutes from './routes/wishlistRoutes.js';
import {
  expireUnpaidBookings,
  markExpiredNoShows,
  sendPaymentDeadlineReminders,
} from './utils/bookingLifecycleService.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Middleware
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:3000',
  'https://booking-murex-three.vercel.app',
  'https://frontend-six-alpha-ql6dtf32br.vercel.app',
  process.env.CLIENT_URL,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
    exposedHeaders: ['X-New-Access-Token'],
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// Static folder for uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health Check API
app.get('/api/health', (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  const isAtlas = (process.env.MONGO_URI || '').includes('mongodb.net');
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    database: {
      connected: isConnected,
      host: mongoose.connection.host || 'unknown',
      name: mongoose.connection.name || 'unknown',
      type: isAtlas ? 'MongoDB Atlas' : 'In-Memory / Local MongoDB',
    },
    version: '1.0.0',
  });
});

// Ensure database connection in serverless or standalone environment
app.use(async (req, res, next) => {
  if (req.path.startsWith('/api')) {
    try {
      await connectDB();
      await Promise.all([
        expireUnpaidBookings(),
        markExpiredNoShows(),
        sendPaymentDeadlineReminders(),
      ]);
    } catch (e) {
      console.warn('DB connect error in middleware:', e.message);
    }
  }
  next();
});

app.use('/api', (req, res, next) => {
  const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
  const excludedPaths = ['/auth/login', '/auth/register', '/auth/logout', '/auth/refresh'];

  if (!isMutation || excludedPaths.includes(req.path)) {
    return next();
  }

  res.once('finish', () => {
    if (res.statusCode >= 200 && res.statusCode < 300) {
      const resource = req.path.split('/').filter(Boolean)[0] || 'app';
      emitRealtimeUpdate(resource);
    }
  });

  next();
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/hostels', hostelRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/wishlist', wishlistRoutes);

// Error Middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5001;

// Start Server (only if not running inside Vercel serverless)
const startServer = async () => {
  try {
    await connectDB();
    await seedData(true);
    const httpServer = createServer(app);
    const io = new SocketIOServer(httpServer, {
      cors: {
        origin: allowedOrigins,
        credentials: true,
      },
    });

    io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth?.token;
        if (typeof token !== 'string' || !token) {
          return next(new Error('Authentication required'));
        }

        const decoded = verifyAccessToken(token);
        if (!decoded?.id) {
          return next(new Error('Invalid authentication token'));
        }

        const user = await User.findById(decoded.id).select('_id isActive');
        if (!user || !user.isActive) {
          return next(new Error('User is not authorized'));
        }

        next();
      } catch {
        next(new Error('Invalid or expired authentication token'));
      }
    });

    setRealtimeServer(io);
    const lifecycleInterval = setInterval(async () => {
      try {
        await expireUnpaidBookings();
        await markExpiredNoShows();
        await sendPaymentDeadlineReminders();
      } catch (error) {
        console.error('Booking lifecycle sweep failed:', error.message);
      }
    }, 60 * 1000);
    lifecycleInterval.unref();

    httpServer.listen(PORT, () => {
      console.log(`🚀 Hostel Booking API Server running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
      console.log(`🌐 Health check available at http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error(`❌ Failed to start server: ${error.message}`);
    process.exit(1);
  }
};

if (!process.env.VERCEL) {
  startServer();
}

export default app;
