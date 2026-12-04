import Room from '../models/Room.js';
import Hostel from '../models/Hostel.js';
import Booking from '../models/Booking.js';
import { processUploadedFile } from '../middleware/uploadMiddleware.js';
import { getOccupiedBedNumbers } from '../utils/bedAvailability.js';
import { ACTIVE_BOOKING_STATUSES } from '../utils/bookingLifecycle.js';
import { getUnlistedAmenities, parseAmenities } from '../utils/amenityValidation.js';

const syncHostelStartingPrice = async (hostel) => {
  const lowestPricedRoom = await Room.findOne({ hostelId: hostel._id })
    .sort({ pricePerMonth: 1 })
    .select('pricePerMonth');

  if (lowestPricedRoom && hostel.startingPrice !== lowestPricedRoom.pricePerMonth) {
    hostel.startingPrice = lowestPricedRoom.pricePerMonth;
    await hostel.save();
  }
};

// @desc    Get rooms by hostel ID
// @route   GET /api/rooms/hostel/:hostelId
// @access  Public
export const getRoomsByHostel = async (req, res, next) => {
  try {
    const { roomType, status, minPrice, maxPrice } = req.query;
    const query = { hostelId: req.params.hostelId };

    if (roomType && roomType !== 'all') query.roomType = roomType;
    if (status && status !== 'all') query.status = status;
    if (minPrice || maxPrice) {
      query.pricePerMonth = {};
      if (minPrice) query.pricePerMonth.$gte = Number(minPrice);
      if (maxPrice) query.pricePerMonth.$lte = Number(maxPrice);
    }

    const rooms = await Room.find(query).sort({ roomNumber: 1 });

    res.status(200).json({
      success: true,
      count: rooms.length,
      rooms,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single room by ID
// @route   GET /api/rooms/:id
// @access  Public
export const getRoomById = async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id).populate('hostelId', 'name city address');
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }
    res.status(200).json({ success: true, room });
  } catch (error) {
    next(error);
  }
};

// @desc    Check room availability for date range
// @route   GET /api/rooms/:id/check-availability
// @access  Public
export const checkRoomAvailability = async (req, res, next) => {
  try {
    const { checkInDate, checkOutDate } = req.query;

    if (!checkInDate || !checkOutDate) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both check-in and check-out dates',
      });
    }

    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);

    if (checkIn >= checkOut) {
      return res.status(400).json({
        success: false,
        message: 'Check-out date must be after check-in date',
      });
    }

    const room = await Room.findById(req.params.id);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    if (room.status !== 'available') {
      const message =
        room.status === 'occupied'
          ? 'This room is marked as fully occupied'
          : 'This room is currently under maintenance';

      return res.status(200).json({
        success: true,
        available: false,
        capacity: room.capacity,
        occupiedBeds: room.capacity,
        remainingBeds: 0,
        bookedBedNumbers: Array.from({ length: room.capacity }, (_, index) => index + 1),
        availableBedNumbers: [],
        message,
      });
    }

    // Find active bookings that overlap with requested date range
    // Overlap condition: (existingCheckIn < requestedCheckOut) AND (existingCheckOut > requestedCheckIn)
    const overlappingBookings = await Booking.find({
      roomId: room._id,
      status: { $in: ACTIVE_BOOKING_STATUSES },
      $or: [
        {
          checkInDate: { $lt: checkOut },
          checkOutDate: { $gt: checkIn },
        },
      ],
    });

    const bookedBedNumbers = getOccupiedBedNumbers(overlappingBookings, room.capacity);
    const bookedBedSet = new Set(bookedBedNumbers);
    const availableBedNumbers = Array.from({ length: room.capacity }, (_, index) => index + 1)
      .filter((bedNumber) => !bookedBedSet.has(bedNumber));
    const activeBedsOccupied = bookedBedNumbers.length;
    const remainingBeds = availableBedNumbers.length;
    const isAvailable = remainingBeds > 0;

    res.status(200).json({
      success: true,
      available: isAvailable,
      capacity: room.capacity,
      occupiedBeds: activeBedsOccupied,
      remainingBeds,
      bookedBedNumbers,
      availableBedNumbers,
      overlappingCount: activeBedsOccupied,
      message: isAvailable 
        ? `${remainingBeds} bed(s) available for the chosen dates`
        : 'No beds available for the selected dates',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new room
// @route   POST /api/rooms
// @access  Private (Hostel Admin / Super Admin)
export const createRoom = async (req, res, next) => {
  try {
    const {
      hostelId,
      roomNumber,
      floor,
      roomType,
      capacity,
      pricePerMonth,
      amenities,
      description,
      status,
    } = req.body;

    // Verify hostel exists and belongs to user
    const hostel = await Hostel.findById(hostelId);
    if (!hostel) {
      return res.status(404).json({ success: false, message: 'Hostel not found' });
    }

    if (
      req.user.role !== 'superadmin' &&
      hostel.adminId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized for this hostel' });
    }

    // Check duplicate room number
    const existing = await Room.findOne({ hostelId, roomNumber });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: `Room number "${roomNumber}" already exists in this hostel`,
      });
    }

    const roomAmenities = parseAmenities(amenities);
    const unlistedAmenities = getUnlistedAmenities(roomAmenities, hostel.amenities);
    if (unlistedAmenities.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Room amenities must be listed under hostel amenities first: ${unlistedAmenities.join(', ')}`,
      });
    }

    const room = await Room.create({
      hostelId,
      roomNumber,
      floor: floor ? Number(floor) : 1,
      roomType: roomType || 'Double',
      capacity: Number(capacity) || 2,
      pricePerMonth: Number(pricePerMonth),
      amenities: roomAmenities,
      description: description || undefined,
      status: status || 'available',
    });

    await syncHostelStartingPrice(hostel);

    res.status(201).json({
      success: true,
      message: 'Room added successfully',
      room,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update room
// @route   PUT /api/rooms/:id
// @access  Private (Hostel Admin / Super Admin)
export const updateRoom = async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    const hostel = await Hostel.findById(room.hostelId);
    if (
      req.user.role !== 'superadmin' &&
      hostel.adminId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized to modify this room' });
    }

    const {
      roomNumber,
      floor,
      roomType,
      capacity,
      pricePerMonth,
      amenities,
      description,
      status,
    } = req.body;

    const roomAmenities =
      amenities === undefined ? room.amenities : parseAmenities(amenities);
    const unlistedAmenities = getUnlistedAmenities(roomAmenities, hostel.amenities);
    if (unlistedAmenities.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Room amenities must be listed under hostel amenities first: ${unlistedAmenities.join(', ')}`,
      });
    }

    if (roomNumber) room.roomNumber = roomNumber;
    if (floor !== undefined) room.floor = Number(floor);
    if (roomType) room.roomType = roomType;
    if (capacity !== undefined) room.capacity = Number(capacity);
    if (pricePerMonth !== undefined) room.pricePerMonth = Number(pricePerMonth);
    room.amenities = roomAmenities;
    if (description !== undefined) room.description = description;
    if (status) room.status = status;

    await room.save();
    await syncHostelStartingPrice(hostel);

    res.status(200).json({
      success: true,
      message: 'Room updated successfully',
      room,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete room
// @route   DELETE /api/rooms/:id
// @access  Private (Hostel Admin / Super Admin)
export const deleteRoom = async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    const hostel = await Hostel.findById(room.hostelId);
    if (
      req.user.role !== 'superadmin' &&
      hostel.adminId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this room' });
    }

    // Check if there are active bookings
    const activeBookings = await Booking.countDocuments({
      roomId: room._id,
      status: { $in: ACTIVE_BOOKING_STATUSES },
    });

    if (activeBookings > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete room with active or pending bookings. Cancel or complete them first.',
      });
    }

    await Room.findByIdAndDelete(req.params.id);
    await syncHostelStartingPrice(hostel);

    res.status(200).json({
      success: true,
      message: 'Room deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload room images
// @route   POST /api/rooms/:id/images
// @access  Private (Hostel Admin / Super Admin)
export const uploadRoomImages = async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'Please upload images' });
    }

    const urls = [];
    for (const file of req.files) {
      const url = await processUploadedFile(file, req);
      if (url) urls.push(url);
    }

    const uniqueUrls = [...new Set(urls)];
    if (req.body.primary === 'true') {
      const uploadedImages = new Set(uniqueUrls);
      room.images = [
        ...uniqueUrls,
        ...room.images.filter((image) => !uploadedImages.has(image)),
      ];
    } else {
      const existingImages = new Set(room.images);
      room.images.push(...uniqueUrls.filter((image) => !existingImages.has(image)));
    }
    await room.save();

    res.status(200).json({
      success: true,
      message: 'Room images uploaded',
      images: room.images,
    });
  } catch (error) {
    next(error);
  }
};
