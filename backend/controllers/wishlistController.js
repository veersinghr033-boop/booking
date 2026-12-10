import mongoose from 'mongoose';
import Hostel from '../models/Hostel.js';
import User from '../models/User.js';

const isValidHostelId = (hostelId) => mongoose.Types.ObjectId.isValid(hostelId);

export const getWishlist = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('wishlist');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const hostelIds = user.wishlist || [];
    const hostels = hostelIds.length ? await Hostel.find({ _id: { $in: hostelIds } }) : [];
    const hostelsById = new Map(hostels.map((hostel) => [hostel._id.toString(), hostel]));

    return res.status(200).json({
      success: true,
      wishlist: hostelIds.map((hostelId) => {
        const hostel = hostelsById.get(hostelId.toString()) || null;
        return {
          hostelId: hostelId.toString(),
          hostel,
          available: hostel?.status === 'approved',
        };
      }),
    });
  } catch (error) {
    return next(error);
  }
};

export const addToWishlist = async (req, res, next) => {
  try {
    const { hostelId } = req.params;
    if (!isValidHostelId(hostelId)) {
      return res.status(404).json({ success: false, message: 'Approved hostel not found' });
    }

    const hostel = await Hostel.findOne({ _id: hostelId, status: 'approved' });
    if (!hostel) {
      return res.status(404).json({ success: false, message: 'Approved hostel not found' });
    }

    const result = await User.updateOne(
      { _id: req.user._id },
      { $addToSet: { wishlist: hostel._id } }
    );
    if (result.matchedCount === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    return res.status(200).json({ success: true, message: 'Hostel saved' });
  } catch (error) {
    return next(error);
  }
};

export const removeFromWishlist = async (req, res, next) => {
  try {
    const { hostelId } = req.params;
    if (!isValidHostelId(hostelId)) {
      return res.status(400).json({ success: false, message: 'Invalid hostel ID' });
    }

    const result = await User.updateOne(
      { _id: req.user._id },
      { $pull: { wishlist: new mongoose.Types.ObjectId(hostelId) } }
    );
    if (result.matchedCount === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    return res.status(200).json({ success: true, message: 'Hostel removed from saved list' });
  } catch (error) {
    return next(error);
  }
};
