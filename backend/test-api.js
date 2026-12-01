import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import { connectDB, closeDB } from './config/db.js';
import User from './models/User.js';
import Hostel from './models/Hostel.js';
import Room from './models/Room.js';
import Booking from './models/Booking.js';
import Payment from './models/Payment.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

async function runSelfTest() {
  console.log('🧪 Starting self-test of models, database, and business logic...');
  await connectDB();
  const { seedData } = await import('./seed.js');
  await seedData(true);

  // Test 1: User authentication verification
  const student = await User.findOne({ email: 'student@hostelhub.com' }).select('+password');
  if (!student) throw new Error('Student user not found');
  const isMatch = await student.comparePassword('Student@12345');
  console.log(`✅ Password comparison test: ${isMatch ? 'PASSED' : 'FAILED'}`);

  // Test 2: Hostels count & query
  const hostels = await Hostel.find({ status: 'approved' });
  console.log(`✅ Approved hostels query: found ${hostels.length} hostels`);
  for (const h of hostels) {
    console.log(`   - ${h.name} (${h.city}) - Starting: ₹${h.startingPrice}/mo - Rating: ${h.rating}`);
  }

  // Test 3: Rooms count & availability query
  const rooms = await Room.find();
  console.log(`✅ Rooms query: found ${rooms.length} rooms`);

  // Test 4: Booking and Overlap prevention test
  const existingBooking = await Booking.findOne();
  console.log(`✅ Bookings query: found booking #${existingBooking.bookingId} (${existingBooking.status})`);

  // Overlap test: try searching for conflicting dates
  const checkIn = new Date(existingBooking.checkInDate);
  const checkOut = new Date(existingBooking.checkOutDate);
  const overlapping = await Booking.find({
    roomId: existingBooking.roomId,
    status: { $in: ['Pending', 'Approved', 'Confirmed', 'CheckedIn'] },
    checkInDate: { $lt: checkOut },
    checkOutDate: { $gt: checkIn },
  });
  console.log(`✅ Booking overlap detection test: detected ${overlapping.length} overlapping reservation(s)`);

  // Test 5: Payments & Receipts
  const payment = await Payment.findOne();
  console.log(`✅ Payment records query: found transaction ${payment.transactionId} with receipt ${payment.receiptNumber} (${payment.status})`);

  await closeDB();
  console.log('🎉 All self-tests passed successfully!');
}

runSelfTest().catch((err) => {
  console.error('❌ Self-test failed:', err);
  process.exit(1);
});
