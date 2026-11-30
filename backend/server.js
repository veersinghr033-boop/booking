import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';

import { connectDB } from './config/db.js';
import { seedData } from './seed.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

// Route Imports
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import hostelRoutes from './routes/hostelRoutes.js';
import roomRoutes from './routes/roomRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';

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
  process.env.CLIENT_URL,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // allow requests with no origin (like mobile apps, curl, or same origin)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true); // Dev-friendly fallback
    },
    credentials: true,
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

// Ensure database connection in serverless or standalone environment
let isDbConnected = false;
app.use(async (req, res, next) => {
  if (!isDbConnected && req.path.startsWith('/api')) {
    try {
      await connectDB();
      await seedData(true);
      isDbConnected = true;
    } catch (e) {
      console.warn('DB connect error in middleware:', e.message);
    }
  }
  next();
});

// Error Middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Start Server (only if not running inside Vercel serverless)
const startServer = async () => {
  try {
    await connectDB();
    await seedData(true);
    isDbConnected = true;
    app.listen(PORT, () => {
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
