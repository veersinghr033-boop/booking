export type Role = 'superadmin' | 'hosteladmin' | 'student';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string;
  avatar?: string;
  college?: string;
  address?: string;
  isActive?: boolean;
  isApproved?: boolean;
  hostelId?: string | Hostel;
  hostel?: Hostel;
  createdAt?: string;
}

export type HostelStatus = 'pending' | 'approved' | 'rejected';
export type GenderType = 'boys' | 'girls' | 'coed';

export interface Hostel {
  _id: string;
  name: string;
  description: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  latitude?: number | null;
  longitude?: number | null;
  genderType: GenderType;
  amenities: string[];
  rules: string[];
  images: string[];
  adminId: string | User;
  status: HostelStatus;
  rejectionReason?: string;
  rating: number;
  numReviews: number;
  startingPrice: number;
  contactPhone?: string;
  contactEmail?: string;
  establishedYear?: number;
  mealIncluded?: boolean;
  createdAt?: string;
}

export interface WishlistItem {
  hostelId: string;
  hostel: Hostel | null;
  available: boolean;
}

export interface HostelCoordinates {
  latitude: number | null;
  longitude: number | null;
}

export interface HostelFormValues {
  name?: string;
  description?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  genderType?: GenderType;
  contactPhone?: string;
  contactEmail?: string;
  mealIncluded?: boolean;
  establishedYear?: number;
  amenities?: string[];
  rules?: string | string[];
  coordinates?: HostelCoordinates | null;
}

export type RoomType = 'Single' | 'Double' | 'Triple' | 'Dormitory';
export type RoomStatus = 'available' | 'occupied' | 'maintenance';

export interface Room {
  _id: string;
  hostelId: string | Hostel;
  roomNumber: string;
  floor: number;
  roomType: RoomType;
  capacity: number;
  occupiedBeds: number;
  pricePerMonth: number;
  amenities: string[];
  images: string[];
  status: RoomStatus;
  description?: string;
  createdAt?: string;
}

export type BookingStatus =
  | 'Pending'
  | 'Approved'
  | 'Confirmed'
  | 'CheckedIn'
  | 'InProgress'
  | 'CheckedOut'
  | 'Rejected'
  | 'Cancelled'
  | 'NoShow'
  | 'Expired'
  | 'Completed';
export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';
export type RefundStatus = 'NotRequired' | 'Pending' | 'Processing' | 'Refunded' | 'Failed';

export interface StudentDetails {
  name: string;
  email: string;
  phone: string;
  college?: string;
  idProofType?: string;
  idProofNumber?: string;
}

export interface Booking {
  _id: string;
  bookingId: string;
  studentId: string | User;
  hostelId: Hostel;
  roomId: Room;
  bedNumber?: number | null;
  bedNumbers?: number[];
  checkInDate: string;
  checkOutDate: string;
  totalDays: number;
  totalAmount: number;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  paymentDeadline?: string;
  checkedInAt?: string;
  checkedOutAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  cancelledBy?: 'guest' | 'admin' | 'system';
  cancellationCharge?: number;
  noShowAt?: string;
  refundStatus: RefundStatus;
  refundAmount?: number;
  refundReason?: string;
  refundTransactionId?: string;
  rescheduleHistory?: Array<{
    _id?: string;
    previousCheckInDate: string;
    previousCheckOutDate: string;
    requestedCheckInDate: string;
    requestedCheckOutDate: string;
    status: 'Pending' | 'Approved' | 'Rejected';
    requestedBy: 'guest' | 'admin';
    reason?: string;
    decisionReason?: string;
  }>;
  statusHistory?: Array<{
    previousStatus: string;
    newStatus: BookingStatus;
    changedBy: 'guest' | 'admin' | 'system';
    reason?: string;
    timestamp: string;
  }>;
  studentDetails: StudentDetails;
  rejectionReason?: string;
  checkInActual?: string;
  checkOutActual?: string;
  notes?: string;
  createdAt: string;
}

export interface Payment {
  _id: string;
  transactionId: string;
  bookingId: string | Booking;
  studentId: string | User;
  hostelId: string | Hostel;
  amount: number;
  currency: string;
  paymentMethod: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  status: PaymentStatus;
  receiptNumber: string;
  paidAt?: string;
  createdAt: string;
}

export interface Review {
  _id: string;
  hostelId: string;
  studentId: User;
  bookingId?: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  type: 'booking' | 'payment' | 'hostel' | 'system';
  isRead: boolean;
  readAt?: string;
  link?: string;
  createdAt: string;
}
