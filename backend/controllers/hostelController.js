import Hostel from '../models/Hostel.js';
import Room from '../models/Room.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { processUploadedFile } from '../middleware/uploadMiddleware.js';
import {
  parseAmenities,
  preserveAssignedAmenities,
} from '../utils/amenityValidation.js';
import { deleteCloudinaryImageIfUnused } from '../utils/cloudinaryImageCleanup.js';
import { parseCoordinates } from '../utils/coordinates.js';

const applyLowestRoomPrices = async (hostels) => {
  if (hostels.length === 0) return;

  const roomPrices = await Room.aggregate([
    { $match: { hostelId: { $in: hostels.map((hostel) => hostel._id) } } },
    { $group: { _id: '$hostelId', startingPrice: { $min: '$pricePerMonth' } } },
  ]);
  const priceByHostelId = new Map(
    roomPrices.map(({ _id, startingPrice }) => [_id.toString(), startingPrice])
  );

  hostels.forEach((hostel) => {
    const lowestRoomPrice = priceByHostelId.get(hostel._id.toString());
    if (lowestRoomPrice !== undefined) hostel.startingPrice = lowestRoomPrice;
  });
};

// @desc    Get all hostels with filters, search, and pagination
// @route   GET /api/hostels
// @access  Public
export const getAllHostels = async (req, res, next) => {
  try {
    const {
      search,
      city,
      genderType,
      amenities,
      minPrice,
      maxPrice,
      status,
      sortBy = 'createdAt',
      order = 'desc',
      page = 1,
      limit = 12,
    } = req.query;

    const query = {};

    // Only approved hostels for unauthenticated or non-superadmin users
    const isSuperAdmin = req.user && req.user.role === 'superadmin';
    if (!isSuperAdmin) {
      query.status = 'approved';
    } else if (status && status !== 'all') {
      query.status = status;
    }

    if (city && city !== 'all') {
      query.city = { $regex: new RegExp(`^${city}$`, 'i') };
    }

    if (genderType && genderType !== 'all') {
      query.genderType = genderType;
    }

    if (amenities) {
      const amenitiesList = Array.isArray(amenities)
        ? amenities
        : amenities.split(',').map((a) => a.trim());
      query.amenities = { $all: amenitiesList };
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } },
        { address: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const sortOptions = {};
    if (sortBy === 'priceAsc') sortOptions.startingPrice = 1;
    else if (sortBy === 'priceDesc') sortOptions.startingPrice = -1;
    else if (sortBy === 'rating') sortOptions.rating = -1;
    else sortOptions[sortBy] = order === 'asc' ? 1 : -1;

    const pageNumber = Math.max(Number(page) || 1, 1);
    const pageSize = Math.max(Number(limit) || 12, 1);
    const hasMinPrice = minPrice !== undefined && minPrice !== '';
    const hasMaxPrice = maxPrice !== undefined && maxPrice !== '';
    const sortByRoomPrice = sortBy === 'priceAsc' || sortBy === 'priceDesc';
    const filterByRoomPrice = hasMinPrice || hasMaxPrice;
    let total;
    let hostels;

    if (filterByRoomPrice || sortByRoomPrice) {
      const allMatchingHostels = await Hostel.find(query)
        .populate('adminId', 'name email phone avatar')
        .sort(sortOptions);
      await applyLowestRoomPrices(allMatchingHostels);

      const filteredHostels = allMatchingHostels.filter((hostel) => {
        const price = hostel.startingPrice;
        return (
          (!hasMinPrice || price >= Number(minPrice)) &&
          (!hasMaxPrice || price <= Number(maxPrice))
        );
      });

      if (sortByRoomPrice) {
        const direction = sortBy === 'priceAsc' ? 1 : -1;
        filteredHostels.sort(
          (a, b) =>
            direction * (a.startingPrice - b.startingPrice) ||
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }

      total = filteredHostels.length;
      hostels = filteredHostels.slice((pageNumber - 1) * pageSize, pageNumber * pageSize);
    } else {
      total = await Hostel.countDocuments(query);
      hostels = await Hostel.find(query)
        .populate('adminId', 'name email phone avatar')
        .sort(sortOptions)
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize);

      await applyLowestRoomPrices(hostels);
    }

    res.status(200).json({
      success: true,
      count: hostels.length,
      total,
      totalPages: Math.ceil(total / pageSize),
      currentPage: pageNumber,
      hostels,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get cities that have approved hostels
// @route   GET /api/hostels/cities
// @access  Public
export const getHostelCities = async (req, res, next) => {
  try {
    const cities = await Hostel.aggregate([
      { $match: { status: 'approved', city: { $type: 'string', $regex: /\S/ } } },
      {
        $addFields: {
          normalizedName: { $toLower: { $trim: { input: '$city' } } },
          firstImage: { $arrayElemAt: [{ $ifNull: ['$images', []] }, 0] },
          hasImage: { $gt: [{ $size: { $ifNull: ['$images', []] } }, 0] },
        },
      },
      { $sort: { hasImage: -1, createdAt: -1 } },
      {
        $group: {
          _id: '$normalizedName',
          name: { $first: { $trim: { input: '$city' } } },
          image: { $first: '$firstImage' },
        },
      },
      { $sort: { name: 1 } },
    ]);

    res.status(200).json({ success: true, cities });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all hostels for Super Admin review
// @route   GET /api/hostels/admin/all
// @access  Private (Super Admin)
export const getHostelsForAdmin = async (req, res, next) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 100);
    const total = await Hostel.countDocuments();
    const hostels = await Hostel.find()
      .populate('adminId', 'name email phone avatar')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    await applyLowestRoomPrices(hostels);

    res.status(200).json({
      success: true,
      count: hostels.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      hostels,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single hostel by ID
// @route   GET /api/hostels/:id
// @access  Public
export const getHostelById = async (req, res, next) => {
  try {
    const hostel = await Hostel.findById(req.params.id).populate(
      'adminId',
      'name email phone avatar'
    );

    if (!hostel) {
      return res.status(404).json({ success: false, message: 'Hostel not found' });
    }

    // Get rooms for this hostel
    const rooms = await Room.find({ hostelId: hostel._id });
    if (rooms.length > 0) {
      hostel.startingPrice = Math.min(...rooms.map((room) => room.pricePerMonth));
    }

    res.status(200).json({
      success: true,
      hostel,
      rooms,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new hostel
// @route   POST /api/hostels
// @access  Private (Hostel Admin / Super Admin)
export const createHostel = async (req, res, next) => {
  try {
    const {
      name,
      description,
      address,
      city,
      state,
      pincode,
      latitude,
      longitude,
      genderType,
      amenities,
      rules,
      contactPhone,
      contactEmail,
      mealIncluded,
      establishedYear,
      adminId,
    } = req.body;

    const coordinates = parseCoordinates(latitude, longitude);
    if (!coordinates) {
      return res.status(400).json({
        success: false,
        message: 'Provide both valid latitude and longitude coordinates',
      });
    }

    const targetAdminId = req.user.role === 'superadmin' && adminId ? adminId : req.user._id;

    // Check if hostel admin already has a hostel
    const existing = await Hostel.findOne({ adminId: targetAdminId });
    if (existing && req.user.role !== 'superadmin') {
      return res.status(400).json({
        success: false,
        message: 'You have already registered a hostel. Each admin can manage one hostel.',
      });
    }

    const initialStatus = req.user.role === 'superadmin' ? 'approved' : 'pending';

    const hostel = await Hostel.create({
      name,
      description,
      address,
      city,
      state,
      pincode,
      ...coordinates,
      genderType: genderType || 'coed',
      amenities: Array.isArray(amenities) ? amenities : (amenities ? JSON.parse(amenities) : undefined),
      rules: Array.isArray(rules) ? rules : (rules ? JSON.parse(rules) : undefined),
      contactPhone: contactPhone || req.user.phone,
      contactEmail: contactEmail || req.user.email,
      mealIncluded: mealIncluded !== undefined ? mealIncluded : true,
      establishedYear: establishedYear ? Number(establishedYear) : 2022,
      adminId: targetAdminId,
      status: initialStatus,
    });

    // Link hostel to user
    await User.findByIdAndUpdate(targetAdminId, { hostelId: hostel._id });

    // Send notification to super admin if submitted by hostel admin
    if (req.user.role === 'hosteladmin') {
      const superAdmins = await User.find({ role: 'superadmin' });
      for (const sa of superAdmins) {
        await Notification.create({
          recipientId: sa._id,
          title: 'New Hostel Registration Request',
          message: `Hostel "${hostel.name}" in ${hostel.city} was submitted for review.`,
          type: 'hostel',
          link: `/admin/hostels`,
        });
      }
    }

    res.status(201).json({
      success: true,
      message: initialStatus === 'approved' 
        ? 'Hostel created and approved' 
        : 'Hostel registration request submitted for approval',
      hostel,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update hostel
// @route   PUT /api/hostels/:id
// @access  Private (Hostel Admin / Super Admin)
export const updateHostel = async (req, res, next) => {
  try {
    const hostel = await Hostel.findById(req.params.id);
    if (!hostel) {
      return res.status(404).json({ success: false, message: 'Hostel not found' });
    }

    // Permission check
    if (
      req.user.role !== 'superadmin' &&
      hostel.adminId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this hostel',
      });
    }

    const {
      name,
      description,
      address,
      city,
      state,
      pincode,
      latitude,
      longitude,
      genderType,
      amenities,
      rules,
      contactPhone,
      contactEmail,
      mealIncluded,
      establishedYear,
    } = req.body;

    if (name) hostel.name = name;
    if (description) hostel.description = description;
    if (address) hostel.address = address;
    if (city) hostel.city = city;
    if (state) hostel.state = state;
    if (pincode) hostel.pincode = pincode;
    if (latitude !== undefined || longitude !== undefined) {
      const coordinates = parseCoordinates(latitude, longitude);
      if (!coordinates) {
        return res.status(400).json({
          success: false,
          message: 'Provide both valid latitude and longitude coordinates',
        });
      }
      hostel.latitude = coordinates.latitude;
      hostel.longitude = coordinates.longitude;
    }
    if (genderType) hostel.genderType = genderType;
    let preservedAmenities = [];
    if (amenities !== undefined) {
      const nextAmenities = parseAmenities(amenities);
      const rooms = await Room.find({ hostelId: hostel._id }).select('amenities');
      const assignedAmenities = [...new Set(rooms.flatMap((room) => room.amenities))];
      const mergedAmenities = preserveAssignedAmenities(nextAmenities, assignedAmenities);
      hostel.amenities = mergedAmenities.amenities;
      preservedAmenities = mergedAmenities.preservedAmenities;
    }
    if (rules) {
      hostel.rules = Array.isArray(rules) ? rules : JSON.parse(rules);
    }
    if (contactPhone !== undefined) hostel.contactPhone = contactPhone;
    if (contactEmail !== undefined) hostel.contactEmail = contactEmail;
    if (mealIncluded !== undefined) hostel.mealIncluded = mealIncluded;
    if (establishedYear !== undefined) hostel.establishedYear = Number(establishedYear);

    await hostel.save();

    res.status(200).json({
      success: true,
      message: preservedAmenities.length
        ? 'Hostel updated. Amenities assigned to rooms were kept on the hostel list.'
        : 'Hostel updated successfully',
      preservedAmenities,
      hostel,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload hostel images
// @route   POST /api/hostels/:id/images
// @access  Private (Hostel Admin / Super Admin)
export const uploadHostelImages = async (req, res, next) => {
  try {
    const hostel = await Hostel.findById(req.params.id);
    if (!hostel) {
      return res.status(404).json({ success: false, message: 'Hostel not found' });
    }

    if (
      req.user.role !== 'superadmin' &&
      hostel.adminId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'Please upload at least one image' });
    }

    const imageUrls = [];
    for (const file of req.files) {
      const url = await processUploadedFile(file, req);
      if (url) imageUrls.push(url);
    }

    const uniqueImageUrls = [...new Set(imageUrls)];
    if (req.body.primary === 'true') {
      const uploadedImages = new Set(uniqueImageUrls);
      hostel.images = [
        ...uniqueImageUrls,
        ...hostel.images.filter((image) => !uploadedImages.has(image)),
      ];
    } else {
      const existingImages = new Set(hostel.images);
      hostel.images.push(...uniqueImageUrls.filter((image) => !existingImages.has(image)));
    }
    await hostel.save();

    res.status(200).json({
      success: true,
      message: 'Images uploaded successfully',
      images: hostel.images,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a hostel image
// @route   DELETE /api/hostels/:id/images/:index
// @access  Private (Hostel Admin / Super Admin)
export const deleteHostelImage = async (req, res, next) => {
  try {
    const imageIndex = Number(req.params.index);
    if (!Number.isInteger(imageIndex) || imageIndex < 0) {
      return res.status(400).json({ success: false, message: 'Invalid image index' });
    }

    const hostel = await Hostel.findById(req.params.id);
    if (!hostel) {
      return res.status(404).json({ success: false, message: 'Hostel not found' });
    }

    if (
      req.user.role !== 'superadmin' &&
      hostel.adminId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    if (imageIndex >= hostel.images.length) {
      return res.status(404).json({ success: false, message: 'Hostel image not found' });
    }

    const imageUrl = hostel.images[imageIndex];
    const cloudinaryDeleted = await deleteCloudinaryImageIfUnused(imageUrl, {
      hostelId: hostel._id,
      sameHostelHasAnotherReference: hostel.images.some(
        (image, index) => index !== imageIndex && image === imageUrl
      ),
    });

    hostel.images.splice(imageIndex, 1);
    await hostel.save();

    res.status(200).json({
      success: true,
      message: cloudinaryDeleted
        ? 'Hostel image deleted from the gallery and Cloudinary'
        : 'Hostel image removed from the gallery; the Cloudinary asset is shared, unmanaged, or already absent',
      images: hostel.images,
      cloudinaryDeleted,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve or Reject Hostel Registration
// @route   PATCH /api/hostels/:id/status
// @access  Private (Super Admin)
export const updateHostelStatus = async (req, res, next) => {
  try {
    const { status, rejectionReason } = req.body;
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value' });
    }

    const hostel = await Hostel.findById(req.params.id);
    if (!hostel) {
      return res.status(404).json({ success: false, message: 'Hostel not found' });
    }

    hostel.status = status;
    if (status === 'rejected' && rejectionReason) {
      hostel.rejectionReason = rejectionReason;
    }
    await hostel.save();

    // Notify the hostel admin
    await Notification.create({
      recipientId: hostel.adminId,
      title: `Hostel ${status.toUpperCase()}`,
      message: status === 'approved' 
        ? `Congratulations! Your hostel "${hostel.name}" has been approved and is now live.`
        : `Your hostel "${hostel.name}" registration was rejected. Reason: ${rejectionReason || 'Details provided by admin.'}`,
      type: 'hostel',
      link: '/hostel-admin',
    });

    res.status(200).json({
      success: true,
      message: `Hostel registration marked as ${status}`,
      hostel,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete hostel
// @route   DELETE /api/hostels/:id
// @access  Private (Super Admin)
export const deleteHostel = async (req, res, next) => {
  try {
    const hostel = await Hostel.findById(req.params.id);
    if (!hostel) {
      return res.status(404).json({ success: false, message: 'Hostel not found' });
    }

    // Delete associated rooms
    await Room.deleteMany({ hostelId: hostel._id });

    // Unlink admin
    await User.findByIdAndUpdate(hostel.adminId, { hostelId: null });

    await Hostel.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Hostel and associated rooms deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get currently logged-in Hostel Admin's hostel
// @route   GET /api/hostels/my/hostel
// @access  Private (Hostel Admin)
export const getMyHostel = async (req, res, next) => {
  try {
    const hostel = await Hostel.findOne({ adminId: req.user._id });
    if (!hostel) {
      return res.status(200).json({
        success: true,
        hostel: null,
        message: 'No hostel registered yet for this account',
      });
    }

    const rooms = await Room.find({ hostelId: hostel._id }).sort({ roomNumber: 1 });

    res.status(200).json({
      success: true,
      hostel,
      rooms,
    });
  } catch (error) {
    next(error);
  }
};
