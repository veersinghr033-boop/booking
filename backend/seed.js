import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';
import Hostel from './models/Hostel.js';
import Room from './models/Room.js';
import Booking from './models/Booking.js';
import Payment from './models/Payment.js';
import Review from './models/Review.js';
import Notification from './models/Notification.js';
import { connectDB } from './config/db.js';
import { generateBookingId, generateTransactionId, generateReceiptNumber } from './utils/bookingIdGenerator.js';

dotenv.config();

export const seedData = async (auto = false) => {
  try {
    if (!auto) {
      await connectDB();
    }

    // Check if data already exists
    const userCount = await User.countDocuments();
    if (userCount > 0 && auto) {
      console.log('📦 Database already contains records. Skipping auto-seeding.');
      return;
    }

    console.log('🧹 Clearing old data for fresh seed...');
    await Promise.all([
      User.deleteMany({}),
      Hostel.deleteMany({}),
      Room.deleteMany({}),
      Booking.deleteMany({}),
      Payment.deleteMany({}),
      Review.deleteMany({}),
      Notification.deleteMany({}),
    ]);

    console.log('👤 Creating users with hashed passwords...');
    // Super Admin
    const superAdmin = await User.create({
      name: 'Super Administrator',
      email: 'superadmin@hostelhub.com',
      password: 'Admin@12345',
      role: 'superadmin',
      phone: '+91 98765 00001',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
      isActive: true,
      isApproved: true,
    });

    // Hostel Admin 1
    const hostelAdmin1 = await User.create({
      name: 'Vikram Malhotra',
      email: 'admin.skyline@hostelhub.com',
      password: 'Hostel@12345',
      role: 'hosteladmin',
      phone: '+91 98765 11111',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
      isActive: true,
      isApproved: true,
    });

    // Hostel Admin 2
    const hostelAdmin2 = await User.create({
      name: 'Sunita Deshmukh',
      email: 'admin.greenwood@hostelhub.com',
      password: 'Hostel@12345',
      role: 'hosteladmin',
      phone: '+91 98765 22222',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
      isActive: true,
      isApproved: true,
    });

    // Hostel Admin 3 (Pending approval hostel)
    const hostelAdmin3 = await User.create({
      name: 'Rajesh Verma',
      email: 'admin.serene@hostelhub.com',
      password: 'Hostel@12345',
      role: 'hosteladmin',
      phone: '+91 98765 33333',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
      isActive: true,
      isApproved: true,
    });

    // Students
    const student1 = await User.create({
      name: 'Aarav Patel',
      email: 'student@hostelhub.com',
      password: 'Student@12345',
      role: 'student',
      phone: '+91 99887 76655',
      college: 'National Institute of Technology',
      address: 'Sector 42, Chandigarh',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
    });

    const student2 = await User.create({
      name: 'Priya Sharma',
      email: 'priya.sharma@hostelhub.com',
      password: 'Student@12345',
      role: 'student',
      phone: '+91 91234 56780',
      college: 'Delhi Technological University',
      address: 'Rohini, New Delhi',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
    });

    console.log('🏢 Creating Hostels...');
    // Hostel 1: Skyline Elite
    const hostel1 = await Hostel.create({
      name: 'Skyline Elite Living & Suites',
      description: 'Luxury student and executive living located right near Koramangala IT hub and major educational campuses. Offering fully air-conditioned rooms, 3-time nutritious buffet meals, high-speed fiber internet, and biometric entry security.',
      address: '14th Main Road, 4th Block, Koramangala',
      city: 'Bangalore',
      state: 'Karnataka',
      pincode: '560034',
      genderType: 'coed',
      amenities: [
        'High-Speed WiFi',
        'Air Conditioning',
        'Nutritious Buffet Meals',
        '24/7 CCTV & Security Guard',
        'Biometric Keyless Access',
        'Power Backup & Inverter',
        'Daily Housekeeping',
        'Study Lounge & Library',
        'Gym & Fitness Zone',
        'Laundromat & Ironing',
      ],
      rules: [
        'Gate closes at 10:30 PM (extension with parent consent via app)',
        'Visitors allowed in ground floor reception lounge only',
        'Strictly zero tolerance for alcohol or smoking',
        'Quiet hours maintained between 11:00 PM and 6:00 AM',
      ],
      images: [
        'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1000&q=80',
      ],
      adminId: hostelAdmin1._id,
      status: 'approved',
      rating: 4.8,
      numReviews: 24,
      startingPrice: 7500,
      contactPhone: '+91 98765 11111',
      contactEmail: 'contact@skylineelite.com',
      mealIncluded: true,
      establishedYear: 2021,
    });
    await User.findByIdAndUpdate(hostelAdmin1._id, { hostelId: hostel1._id });

    // Hostel 2: Greenwood Premium Girls Residency
    const hostel2 = await Hostel.create({
      name: 'Greenwood Premium Girls Residency',
      description: 'An exclusive, serene and ultra-secure residency for female university students and working professionals. Equipped with 24-hour female wardens, biometric gates, study pods, healthy hygienic food, and direct proximity to Symbiosis and MIT campuses.',
      address: 'Plot 28, Lane 5, Viman Nagar',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411014',
      genderType: 'girls',
      amenities: [
        'High-Speed WiFi',
        'Air Conditioning',
        '24/7 Female Warden & Guards',
        'Hygienic 3-Time Meals',
        'RO Water on Each Floor',
        'Soundproof Study Hall',
        'Attached Modern Washrooms',
        'Weekly Linen & Laundry Service',
        'Doctor on Call',
      ],
      rules: [
        'Curfew is 10:00 PM sharp',
        'Valid college or workplace ID card compulsory at check-in',
        'Prior intimation for night-outs through parent verification',
      ],
      images: [
        'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1000&q=80',
      ],
      adminId: hostelAdmin2._id,
      status: 'approved',
      rating: 4.9,
      numReviews: 18,
      startingPrice: 6800,
      contactPhone: '+91 98765 22222',
      contactEmail: 'support@greenwoodgirls.com',
      mealIncluded: true,
      establishedYear: 2020,
    });
    await User.findByIdAndUpdate(hostelAdmin2._id, { hostelId: hostel2._id });

    // Hostel 3: Serene Heights Campus Villa (Pending for Super Admin approval demo)
    const hostel3 = await Hostel.create({
      name: 'Serene Heights Campus Villa',
      description: 'Brand new luxury accommodation complex situated next to North Campus universities. Featuring private study desks, rooftop cafeteria, high-speed mesh Wi-Fi, and recreational games room.',
      address: 'Block C, Model Town III',
      city: 'Delhi',
      state: 'Delhi',
      pincode: '110009',
      genderType: 'boys',
      amenities: [
        'High-Speed WiFi',
        'Air Conditioning',
        'Power Backup',
        'Rooftop Cafeteria',
        'Game Room with Table Tennis',
        '24/7 Security CCTV',
      ],
      rules: [
        'Visitors allowed between 4:00 PM and 7:00 PM',
        'Strict cleanliness and hygiene standards in common areas',
      ],
      images: [
        'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80',
      ],
      adminId: hostelAdmin3._id,
      status: 'pending', // PENDING APPROVAL!
      rating: 0,
      numReviews: 0,
      startingPrice: 8000,
      contactPhone: '+91 98765 33333',
      contactEmail: 'contact@sereneheights.com',
      mealIncluded: true,
      establishedYear: 2025,
    });
    await User.findByIdAndUpdate(hostelAdmin3._id, { hostelId: hostel3._id });

    console.log('🛏️ Creating Rooms...');
    // Rooms for Skyline Elite (Hostel 1)
    const room101 = await Room.create({
      hostelId: hostel1._id,
      roomNumber: '101',
      floor: 1,
      roomType: 'Single',
      capacity: 1,
      pricePerMonth: 12000,
      pricePerDay: 450,
      amenities: ['Private Attached Bathroom', 'Air Conditioning', 'Ergonomic Desk & Chair', 'Large Wardrobe', 'Balcony'],
      images: [
        'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80',
      ],
      description: 'Exclusive private single room with personal balcony, executive study desk and attached luxury washroom.',
      status: 'available',
    });

    const room102 = await Room.create({
      hostelId: hostel1._id,
      roomNumber: '102',
      floor: 1,
      roomType: 'Double',
      capacity: 2,
      pricePerMonth: 8500,
      pricePerDay: 320,
      amenities: ['Attached Bathroom', 'Air Conditioning', 'Twin Study Desks', 'Twin Wardrobes'],
      images: [
        'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80',
      ],
      description: 'Comfortable twin sharing room with ample sunlight, modern furnishing, and personal storage spaces.',
      status: 'available',
    });

    const room201 = await Room.create({
      hostelId: hostel1._id,
      roomNumber: '201',
      floor: 2,
      roomType: 'Triple',
      capacity: 3,
      pricePerMonth: 7500,
      pricePerDay: 280,
      amenities: ['Attached Bathroom', 'Ceiling Fans & Cooler', 'Individual Lockers', 'Study Nook'],
      images: [
        'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
      ],
      description: 'Spacious triple sharing room ideal for group of friends, with dedicated lockers and large washroom.',
      status: 'available',
    });

    // Rooms for Greenwood (Hostel 2)
    const roomG1 = await Room.create({
      hostelId: hostel2._id,
      roomNumber: 'G-101',
      floor: 1,
      roomType: 'Single',
      capacity: 1,
      pricePerMonth: 11000,
      pricePerDay: 420,
      amenities: ['Attached Washroom', 'Air Conditioning', 'Full Length Mirror & Dressing Table', 'Bookshelf'],
      images: [
        'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
      ],
      description: 'Premium peaceful single suite designed for focused studies with high-speed internet and ergonomic seating.',
      status: 'available',
    });

    const roomG2 = await Room.create({
      hostelId: hostel2._id,
      roomNumber: 'G-102',
      floor: 1,
      roomType: 'Double',
      capacity: 2,
      pricePerMonth: 6800,
      pricePerDay: 260,
      amenities: ['Attached Washroom', 'Twin Desks', 'Custom Wardrobes', 'High Speed WiFi'],
      images: [
        'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=800&q=80',
      ],
      description: 'Bright twin sharing room with custom storage, warm aesthetic lighting and plush mattresses.',
      status: 'available',
    });

    console.log('📅 Creating Sample Bookings...');
    // Booking 1: Confirmed and Paid
    const booking1 = await Booking.create({
      bookingId: generateBookingId(),
      studentId: student1._id,
      hostelId: hostel1._id,
      roomId: room102._id,
      checkInDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // in 2 days
      checkOutDate: new Date(Date.now() + 32 * 24 * 60 * 60 * 1000), // in 32 days
      totalDays: 30,
      totalAmount: 8500,
      status: 'Confirmed',
      paymentStatus: 'Paid',
      studentDetails: {
        name: student1.name,
        email: student1.email,
        phone: student1.phone,
        college: student1.college,
        idProofType: 'College ID',
        idProofNumber: 'NITB-2023-CS-042',
      },
      notes: 'Need ground floor room if possible for easy bicycle parking.',
    });

    // Payment for Booking 1
    const payment1 = await Payment.create({
      transactionId: generateTransactionId(),
      bookingId: booking1._id,
      studentId: student1._id,
      hostelId: hostel1._id,
      amount: 8500,
      currency: 'INR',
      paymentMethod: 'Razorpay UPI (GPay)',
      razorpayOrderId: 'order_seed_001',
      razorpayPaymentId: 'pay_seed_001',
      razorpaySignature: 'sig_seed_001',
      status: 'Paid',
      receiptNumber: generateReceiptNumber(),
      paidAt: new Date(),
    });

    // Booking 2: Pending booking for student 2
    const booking2 = await Booking.create({
      bookingId: generateBookingId(),
      studentId: student2._id,
      hostelId: hostel2._id,
      roomId: roomG1._id,
      checkInDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      checkOutDate: new Date(Date.now() + 65 * 24 * 60 * 60 * 1000),
      totalDays: 60,
      totalAmount: 22000,
      status: 'Pending',
      paymentStatus: 'Pending',
      studentDetails: {
        name: student2.name,
        email: student2.email,
        phone: student2.phone,
        college: student2.college,
        idProofType: 'Aadhaar Card',
        idProofNumber: '4589 1234 9876',
      },
      notes: 'Preparing for competitive engineering exam, require quiet corner room.',
    });

    console.log('⭐ Creating Reviews...');
    await Review.create({
      hostelId: hostel1._id,
      studentId: student1._id,
      bookingId: booking1._id,
      rating: 5,
      comment: 'Outstanding hostel! The WiFi is super fast, food tastes like home cooking, and the security staff is always courteous and helpful.',
    });

    console.log('🔔 Creating Notifications...');
    await Notification.create({
      recipientId: superAdmin._id,
      title: 'Hostel Registration Pending',
      message: 'Hostel "Serene Heights Campus Villa" has requested platform registration and awaits your review.',
      type: 'hostel',
      link: '/admin/hostels',
    });

    await Notification.create({
      recipientId: hostelAdmin1._id,
      title: 'New Confirmed Booking',
      message: `Booking #${booking1.bookingId} confirmed and paid by ${student1.name}.`,
      type: 'booking',
      link: '/hostel-admin/bookings',
    });

    await Notification.create({
      recipientId: student1._id,
      title: 'Payment Receipt Ready',
      message: `Payment of ₹8500 received for Booking #${booking1.bookingId}. Receipt: ${payment1.receiptNumber}`,
      type: 'payment',
      link: '/student/bookings',
    });

    console.log('🎉 Seed completed successfully!');
    console.log('--------------------------------------------------');
    console.log('Ready-to-use Demo Accounts:');
    console.log('1. Super Admin:   superadmin@hostelhub.com       / Admin@12345');
    console.log('2. Hostel Admin 1: admin.skyline@hostelhub.com    / Hostel@12345');
    console.log('3. Hostel Admin 2: admin.greenwood@hostelhub.com  / Hostel@12345');
    console.log('4. Student:        student@hostelhub.com         / Student@12345');
    console.log('--------------------------------------------------');
  } catch (error) {
    console.error('❌ Error during seeding:', error);
  }
};

// If run directly via `npm run seed` or `node seed.js`
if (process.argv[1].endsWith('seed.js')) {
  seedData(false).then(() => {
    process.exit(0);
  });
}
