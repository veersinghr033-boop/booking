import User from '../models/User.js';
import Hostel from '../models/Hostel.js';
import Room from '../models/Room.js';
import Booking from '../models/Booking.js';
import Payment from '../models/Payment.js';
import { ACTIVE_BOOKING_STATUSES } from '../utils/bookingLifecycle.js';

// @desc    Get Super Admin Dashboard Analytics
// @route   GET /api/dashboard/superadmin
// @access  Private (Super Admin)
export const getSuperAdminStats = async (req, res, next) => {
  try {
    const totalHostels = await Hostel.countDocuments();
    const approvedHostels = await Hostel.countDocuments({ status: 'approved' });
    const pendingHostels = await Hostel.countDocuments({ status: 'pending' });
    const rejectedHostels = await Hostel.countDocuments({ status: 'rejected' });

    const totalStudents = await User.countDocuments({ role: 'student' });
    const totalHostelAdmins = await User.countDocuments({ role: 'hosteladmin' });
    const totalUsers = await User.countDocuments();

    const totalBookings = await Booking.countDocuments();
    const pendingBookings = await Booking.countDocuments({ status: 'Pending' });
    const approvedBookings = await Booking.countDocuments({ status: 'Approved' });
    const confirmedBookings = await Booking.countDocuments({ status: 'Confirmed' });
    const checkedInBookings = await Booking.countDocuments({ status: 'CheckedIn' });
    const completedBookings = await Booking.countDocuments({ status: 'Completed' });
    const cancelledBookings = await Booking.countDocuments({ status: 'Cancelled' });

    // Revenue calculation
    const revenueAggregation = await Payment.aggregate([
      { $match: { status: 'Paid' } },
      { $group: { _id: null, totalRevenue: { $sum: '$amount' } } },
    ]);
    const totalRevenue = revenueAggregation.length > 0 ? revenueAggregation[0].totalRevenue : 0;

    // Monthly revenue trend (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);

    const monthlyRevenue = await Payment.aggregate([
      {
        $match: {
          status: 'Paid',
          paidAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$paidAt' },
            month: { $month: '$paidAt' },
          },
          revenue: { $sum: '$amount' },
          transactions: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Format monthly data
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const revenueChart = monthlyRevenue.map((item) => ({
      name: `${monthNames[item._id.month - 1]} ${item._id.year}`,
      revenue: item.revenue,
      transactions: item.transactions,
    }));

    // Recent 5 bookings
    const recentBookings = await Booking.find()
      .populate('studentId', 'name email phone avatar')
      .populate('hostelId', 'name city')
      .populate('roomId', 'roomNumber roomType')
      .sort({ createdAt: -1 })
      .limit(5);

    // Recent 5 hostel registration requests
    const pendingHostelRequests = await Hostel.find({ status: 'pending' })
      .populate('adminId', 'name email phone')
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      stats: {
        hostels: {
          total: totalHostels,
          approved: approvedHostels,
          pending: pendingHostels,
          rejected: rejectedHostels,
        },
        users: {
          total: totalUsers,
          students: totalStudents,
          hostelAdmins: totalHostelAdmins,
        },
        bookings: {
          total: totalBookings,
          pending: pendingBookings,
          approved: approvedBookings,
          confirmed: confirmedBookings,
          checkedIn: checkedInBookings,
          completed: completedBookings,
          cancelled: cancelledBookings,
        },
        revenue: {
          total: totalRevenue,
          chart: revenueChart,
        },
        recentBookings,
        pendingHostelRequests,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Hostel Admin Dashboard Analytics
// @route   GET /api/dashboard/hosteladmin
// @access  Private (Hostel Admin)
export const getHostelAdminStats = async (req, res, next) => {
  try {
    const hostel = await Hostel.findOne({ adminId: req.user._id });
    if (!hostel) {
      return res.status(200).json({
        success: true,
        hasHostel: false,
        message: 'No hostel associated with this account',
        stats: null,
      });
    }

    const rooms = await Room.find({ hostelId: hostel._id });
    const totalRooms = rooms.length;
    const totalCapacity = rooms.reduce((sum, r) => sum + r.capacity, 0);

    // Calculate occupied beds based on current active bookings
    const today = new Date();
    const activeBookings = await Booking.find({
      hostelId: hostel._id,
      status: { $in: ['Confirmed', 'CheckedIn'] },
      paymentStatus: 'Paid',
      checkInDate: { $lte: today },
      checkOutDate: { $gte: today },
    });
    const occupiedBeds = activeBookings.reduce(
      (total, booking) => total + (booking.bedNumbers?.length || 1),
      0,
    );
    const occupancyRate = totalCapacity > 0 ? Math.round((occupiedBeds / totalCapacity) * 100) : 0;

    // Booking counts
    const totalBookings = await Booking.countDocuments({ hostelId: hostel._id });
    const pendingBookings = await Booking.countDocuments({ hostelId: hostel._id, status: 'Pending' });
    const approvedBookings = await Booking.countDocuments({ hostelId: hostel._id, status: 'Approved' });
    const confirmedBookings = await Booking.countDocuments({ hostelId: hostel._id, status: 'Confirmed' });
    const checkedInBookings = await Booking.countDocuments({ hostelId: hostel._id, status: 'CheckedIn' });
    const completedBookings = await Booking.countDocuments({ hostelId: hostel._id, status: 'Completed' });
    const cancelledBookings = await Booking.countDocuments({ hostelId: hostel._id, status: 'Cancelled' });

    // Revenue
    const revenueAggregation = await Payment.aggregate([
      { $match: { hostelId: hostel._id, status: 'Paid' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    const totalRevenue = revenueAggregation.length > 0 ? revenueAggregation[0].total : 0;

    // Recent bookings
    const recentBookings = await Booking.find({ hostelId: hostel._id })
      .populate('studentId', 'name email phone avatar college')
      .populate('roomId', 'roomNumber roomType')
      .sort({ createdAt: -1 })
      .limit(8);

    res.status(200).json({
      success: true,
      hasHostel: true,
      hostel,
      stats: {
        rooms: {
          total: totalRooms,
          capacity: totalCapacity,
          occupied: occupiedBeds,
          available: Math.max(0, totalCapacity - occupiedBeds),
          occupancyRate,
        },
        bookings: {
          total: totalBookings,
          pending: pendingBookings,
          approved: approvedBookings,
          confirmed: confirmedBookings,
          checkedIn: checkedInBookings,
          completed: completedBookings,
          cancelled: cancelledBookings,
        },
        revenue: {
          total: totalRevenue,
        },
        recentBookings,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Student Dashboard Analytics
// @route   GET /api/dashboard/student
// @access  Private (Student)
export const getStudentStats = async (req, res, next) => {
  try {
    const studentId = req.user._id;

    const totalBookings = await Booking.countDocuments({ studentId });
    const activeBookings = await Booking.countDocuments({
      studentId,
      status: { $in: ACTIVE_BOOKING_STATUSES },
    });
    const completedBookings = await Booking.countDocuments({
      studentId,
      status: 'Completed',
    });

    const paymentAggregation = await Payment.aggregate([
      { $match: { studentId, status: 'Paid' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    const totalSpent = paymentAggregation.length > 0 ? paymentAggregation[0].total : 0;

    // Upcoming booking
    const upcomingBooking = await Booking.findOne({
      studentId,
      status: 'Confirmed',
      checkInDate: { $gte: new Date() },
    })
      .populate('hostelId', 'name city address contactPhone images')
      .populate('roomId', 'roomNumber roomType')
      .sort({ checkInDate: 1 });

    const recentBookings = await Booking.find({ studentId })
      .populate('hostelId', 'name city address images')
      .populate('roomId', 'roomNumber roomType pricePerMonth')
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      stats: {
        totalBookings,
        activeBookings,
        completedBookings,
        totalSpent,
        upcomingBooking,
        recentBookings,
      },
    });
  } catch (error) {
    next(error);
  }
};
