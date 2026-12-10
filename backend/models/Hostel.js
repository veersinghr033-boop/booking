import mongoose from 'mongoose';

const hostelSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide the hostel name'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Please provide hostel description'],
    },
    address: {
      type: String,
      required: [true, 'Please provide the physical address'],
    },
    city: {
      type: String,
      required: [true, 'Please provide city'],
      trim: true,
      index: true,
    },
    state: {
      type: String,
      required: [true, 'Please provide state'],
      trim: true,
    },
    pincode: {
      type: String,
      required: [true, 'Please provide pincode'],
      trim: true,
    },
    latitude: {
      type: Number,
      min: -90,
      max: 90,
      default: null,
    },
    longitude: {
      type: Number,
      min: -180,
      max: 180,
      default: null,
    },
    genderType: {
      type: String,
      enum: ['boys', 'girls', 'coed'],
      default: 'coed',
    },
    amenities: {
      type: [String],
      default: ['WiFi', 'CCTV Security', '24/7 Power Backup', 'RO Purified Water'],
    },
    rules: {
      type: [String],
      default: [
        'Curfew time is 10:00 PM',
        'Valid college/work ID card required',
        'No smoking or alcohol on premises',
        'Visitors allowed only in common lounge',
      ],
    },
    images: {
      type: [String],
      default: [
        'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80',
      ],
    },
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    numReviews: {
      type: Number,
      default: 0,
    },
    startingPrice: {
      type: Number,
      default: 5000,
    },
    contactPhone: {
      type: String,
      default: '',
    },
    contactEmail: {
      type: String,
      default: '',
    },
    establishedYear: {
      type: Number,
      default: 2020,
    },
    mealIncluded: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Search text index
hostelSchema.index({ name: 'text', city: 'text', address: 'text' });

export default mongoose.model('Hostel', hostelSchema);
