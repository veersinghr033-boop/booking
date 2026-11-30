import mongoose from 'mongoose';

const roomSchema = new mongoose.Schema(
  {
    hostelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hostel',
      required: true,
      index: true,
    },
    roomNumber: {
      type: String,
      required: [true, 'Please provide room number or identifier'],
      trim: true,
    },
    floor: {
      type: Number,
      default: 1,
    },
    roomType: {
      type: String,
      enum: ['Single', 'Double', 'Triple', 'Dormitory'],
      default: 'Double',
      required: true,
    },
    capacity: {
      type: Number,
      required: [true, 'Please provide room capacity / total beds'],
      min: [1, 'Capacity must be at least 1'],
    },
    occupiedBeds: {
      type: Number,
      default: 0,
      min: 0,
    },
    pricePerMonth: {
      type: Number,
      required: [true, 'Please specify price per month'],
    },
    pricePerDay: {
      type: Number,
      required: [true, 'Please specify price per day'],
    },
    amenities: {
      type: [String],
      default: ['Attached Bathroom', 'Study Table & Chair', 'Wardrobe', 'High-Speed WiFi'],
    },
    images: {
      type: [String],
      default: [
        'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80',
      ],
    },
    status: {
      type: String,
      enum: ['available', 'occupied', 'maintenance'],
      default: 'available',
    },
    description: {
      type: String,
      default: 'Spacious and well-ventilated room with modern amenities and personal storage.',
    },
  },
  {
    timestamps: true,
  }
);

roomSchema.index({ hostelId: 1, roomNumber: 1 }, { unique: true });

export default mongoose.model('Room', roomSchema);
