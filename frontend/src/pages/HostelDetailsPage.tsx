import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { bookingApi, hostelApi, reviewApi } from '../services/api';
import { Booking, Hostel, Room, Review } from '../types';
import { RoomCard } from '../components/RoomCard';
import { BookingModal } from '../components/BookingModal';
import { ReviewModal } from '../components/ReviewModal';
import { useAuth } from '../context/AuthContext';
import {
  MapPin,
  Star,
  ShieldCheck,
  Utensils,
  Phone,
  Mail,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Building,
  Sparkles,
  MessageSquare,
  ArrowLeft,
  Heart,
} from 'lucide-react';
import { Button, Spin, Tag, Rate, Avatar, message } from 'antd';
import { useLiveRefresh } from '../hooks/useLiveRefresh';
import { useWishlist } from '../hooks/useWishlist';
import { HostelMap } from '../components/HostelMap';

export const HostelDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { savedIds, busyIds, toggleWishlist } = useWishlist();

  const [hostel, setHostel] = useState<Hostel | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [canReview, setCanReview] = useState<boolean>(false);
  const [checkingReviewEligibility, setCheckingReviewEligibility] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  // Modals
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [bookingModalOpen, setBookingModalOpen] = useState<boolean>(false);
  const [reviewModalOpen, setReviewModalOpen] = useState<boolean>(false);

  const fetchHostelData = async (silent = false) => {
    if (!id) return;
    try {
      if (!silent) setLoading(true);
      const [hostelRes, reviewRes] = await Promise.all([
        hostelApi.getById(id),
        reviewApi.getByHostel(id),
      ]);

      if (hostelRes.data.success) {
        setHostel(hostelRes.data.hostel);
        setRooms(hostelRes.data.rooms || []);
      }
      if (reviewRes.data.success) {
        setReviews(reviewRes.data.reviews || []);
      }
    } catch (err) {
      console.error(err);
      if (!silent) message.error('Hostel details could not be loaded');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchHostelData();
  }, [id]);

  useEffect(() => {
    let active = true;

    if (!id || !isAuthenticated || user?.role !== 'student') {
      setCanReview(false);
      setCheckingReviewEligibility(false);
      return () => {
        active = false;
      };
    }

    setCanReview(false);
    setCheckingReviewEligibility(true);
    bookingApi
      .getMyBookings()
      .then((res) => {
        if (active && res.data.success) {
          setCanReview(
            res.data.bookings.some(
              (booking: Booking) =>
                booking.hostelId?._id === id && booking.status === 'Completed'
            )
          );
        }
      })
      .catch((err) => {
        console.error('Failed to check review eligibility:', err);
        if (active) message.error('Could not verify review eligibility. Try again from your bookings.');
      })
      .finally(() => {
        if (active) setCheckingReviewEligibility(false);
      });

    return () => {
      active = false;
    };
  }, [id, isAuthenticated, user?.role]);

  useLiveRefresh(() => fetchHostelData(true), 30000, Boolean(id));

  const handleSelectBooking = (room: Room) => {
    if (!isAuthenticated) {
      message.info('Please sign in as a student to book a room');
      navigate('/login');
      return;
    }
    if (user?.role !== 'student') {
      message.warning('Only student accounts can book rooms. Please log in with a student account.');
      return;
    }
    setSelectedRoom(room);
    setBookingModalOpen(true);
  };

  const handleBookingSuccess = () => {
    navigate('/student');
  };
  const fetchReviews = async () => {
    if (!id) return;
    try {
      const reviewRes = await reviewApi.getByHostel(id);
      if (reviewRes.data.success) {
        setReviews(reviewRes.data.reviews || [])
      }


    } catch (error) {
      console.error('Failed to fetch reviews:', error);
    }

  }
  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  if (!hostel) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <Building className="w-16 h-16 mx-auto text-slate-300 mb-4" />
        <h2 className="text-2xl font-bold text-slate-800">Hostel Not Found</h2>
        <p className="text-slate-500 mt-2 mb-6">The hostel listing you requested does not exist or was removed.</p>
        <Link to="/hostels">
          <Button type="primary" className="rounded-xl">Browse All Hostels</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">

      {/* Back button & Breadcrumb */}
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
        <Link to="/hostels" className="hover:text-indigo-600 flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Hostels
        </Link>
        <span>/</span>
        <span className="text-slate-800">{hostel.name}</span>
      </div>

      {/* Title & Quick Info */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="px-3 py-1 text-xs font-bold rounded-full bg-indigo-100 text-indigo-700 uppercase tracking-wider">
              {hostel.genderType} Living
            </span>
            {hostel.status === 'approved' && (
              <span className="px-3 py-1 text-xs font-bold rounded-full bg-emerald-100 text-emerald-800 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Verified Property
              </span>
            )}
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight break-words">
            {hostel.name}
          </h1>
          <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 mt-1">
            <MapPin className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>{hostel.address}, {hostel.city}, {hostel.state} - {hostel.pincode}</span>
          </div>
          {typeof hostel.latitude === 'number' && typeof hostel.longitude === 'number' && (
            <div className="mt-4 max-w-2xl">
              <HostelMap hostels={[hostel]} className="h-56" />
            </div>
          )}
        </div>

        {/* Rating summary & Review button */}
        <div className="flex flex-wrap items-center justify-between sm:justify-start gap-4 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm shrink-0">
          <div className="text-left md:text-right">
            <div className="flex items-center gap-1 justify-start md:justify-end font-black text-lg text-slate-900">
              <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
              <span>{hostel.rating > 0 ? hostel.rating.toFixed(1) : 'New'}</span>
            </div>
            <span className="text-xs text-slate-500">{hostel.numReviews} Verified Reviews</span>
          </div>
          <Button
            type="default"
            aria-label={savedIds.has(hostel._id) ? 'Remove from saved hostels' : 'Save hostel'}
            aria-pressed={savedIds.has(hostel._id)}
            disabled={busyIds.has(hostel._id)}
            icon={
              <Heart
                className={`h-4 w-4 ${savedIds.has(hostel._id) ? 'fill-rose-500 text-rose-500' : ''
                  }`}
              />
            }
            onClick={() => toggleWishlist(hostel)}
            className="rounded-xl text-xs font-bold text-indigo-600 border-indigo-200 hover:border-indigo-500"
          >
            {savedIds.has(hostel._id) ? 'Saved' : 'Save'}
          </Button>
          {isAuthenticated && user?.role === 'student' && (
            <Button
              type="default"
              onClick={() => setReviewModalOpen(true)}
              disabled={!canReview || checkingReviewEligibility}
              className="rounded-xl text-xs font-bold text-indigo-600 border-indigo-200 hover:border-indigo-500"
            >
              {checkingReviewEligibility
                ? 'Checking review access'
                : canReview
                  ? 'Write Review'
                  : 'Available after completed stay'}
            </Button>
          )}
        </div>
      </div>

      {/* Image Gallery */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 rounded-3xl overflow-hidden shadow-sm">
        <div className="md:col-span-2 aspect-[16/11] bg-slate-100 overflow-hidden">
          <img
            src={hostel.images[0] || 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80'}
            alt={hostel.name}
            className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
          />
        </div>
        <div className="md:col-span-1 flex flex-col gap-4">
          <div className="h-1/2 aspect-[16/11] bg-slate-100 overflow-hidden">
            <img
              src={hostel.images[1] || 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80'}
              alt="Room view"
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
            />
          </div>
          <div className="h-1/2 aspect-[16/11] bg-slate-100 overflow-hidden">
            <img
              src={hostel.images[2] || 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80'}
              alt="Amenities view"
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
            />
          </div>
        </div>
        <div className="md:col-span-1 aspect-[16/11] md:aspect-auto bg-slate-100 overflow-hidden">
          <img
            src={hostel.images[0] || 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80'}
            alt="Interior"
            className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
          />
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">

        {/* Left 2 Cols: Details, Amenities, Rules, Rooms */}
        <div className="lg:col-span-2 space-y-10">

          {/* Description */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 space-y-4 shadow-sm">
            <h3 className="text-xl font-bold text-slate-900">About This Residence</h3>
            <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-line">
              {hostel.description}
            </p>
          </div>

          {/* Amenities & Facilities */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 space-y-4 shadow-sm">
            <h3 className="text-xl font-bold text-slate-900">Hostel Amenities & Facilities</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
              {hostel.amenities.map((amenity, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs font-semibold text-slate-700"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span className="truncate">{amenity}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Available Rooms Section */}
          <div id="rooms" className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                  Room Options
                </span>
                <h3 className="text-2xl font-black text-slate-900">Available Rooms & Beds</h3>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                {rooms.length} Room Configurations
              </span>
            </div>

            {rooms.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
                <p className="text-slate-500 text-sm">No rooms listed currently for this hostel.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {rooms.map((room) => (
                  <RoomCard
                    key={room._id}
                    room={room}
                    onSelectBooking={handleSelectBooking}
                  />
                ))}
              </div>
            )}
          </div>

          {/* House Rules */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 space-y-4 shadow-sm">
            <h3 className="text-xl font-bold text-slate-900">Hostel House Rules & Regulations</h3>
            <div className="space-y-2.5 pt-2">
              {hostel.rules.map((rule, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 mt-1.5 shrink-0"></span>
                  <span>{rule}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Resident Reviews */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 space-y-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-900">Resident Feedback & Reviews</h3>
                <p className="text-xs text-slate-500">{reviews.length} Verified Student Experiences</p>
              </div>
            </div>

            {reviews.length === 0 ? (
              <p className="text-slate-400 text-xs italic">
                Be the first verified student to stay and write a review!
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {reviews.map((rev) => (
                  <div key={rev._id} className="py-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <Avatar src={rev.studentId?.avatar} className="bg-indigo-100 text-indigo-700">
                          {rev.studentId?.name?.charAt(0) || 'S'}
                        </Avatar>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{rev.studentId?.name}</p>
                          <p className="text-[11px] text-slate-400">{rev.studentId?.college || 'Resident'}</p>
                        </div>
                      </div>
                      <Rate disabled defaultValue={rev.rating} className="text-xs text-amber-400" />
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed pl-10">
                      "{rev.comment}"
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Right Col: Booking Card & Admin Info */}
        <div className="space-y-6">

          {/* Quick Booking Box */}
          <div className="sticky top-24 bg-white p-6 rounded-3xl border border-indigo-100 shadow-xl shadow-indigo-100/40 space-y-5">
            <div>
              <span className="text-xs text-slate-400 block font-medium">Starts from</span>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-black text-indigo-700">
                  ₹{hostel.startingPrice.toLocaleString()}
                </span>
                <span className="text-sm text-slate-500">/month</span>
              </div>
            </div>

            <div className="space-y-2.5 text-xs text-slate-600 border-t border-b border-slate-100 py-4">
              <div className="flex items-center justify-between">
                <span>Direct Online Booking</span>
                <span className="font-bold text-emerald-600">Available</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Brokerage / Commission</span>
                <span className="font-bold text-slate-900">₹0 (Zero)</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Meal Service</span>
                <span className="font-bold text-slate-900">{hostel.mealIncluded ? 'Included in Rent' : 'Optional'}</span>
              </div>
            </div>

            <a href="#rooms" className="block">
              <Button
                type="primary"
                size="large"
                block
                className="rounded-xl font-bold bg-indigo-600 hover:bg-indigo-700 h-12 text-sm shadow-md shadow-indigo-200"
              >
                Choose Room & Book
              </Button>
            </a>

            {/* Warden / Admin Contact Info */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2 text-xs">
              <span className="font-bold text-slate-700 block uppercase tracking-wider text-[11px]">
                Hostel Administration
              </span>
              <div className="flex items-center gap-2 text-slate-600">
                <Phone className="w-3.5 h-3.5 text-indigo-500" />
                <span>{hostel.contactPhone || '+91 98765 00001'}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <Mail className="w-3.5 h-3.5 text-indigo-500" />
                <span>{hostel.contactEmail || 'contact@hostelhub.com'}</span>
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* Booking Form Modal */}
      {selectedRoom && (
        <BookingModal
          open={bookingModalOpen}
          hostel={hostel}
          room={selectedRoom}
          onClose={() => setBookingModalOpen(false)}
          onBookingSuccess={handleBookingSuccess}
        />
      )}

      {/* Review Modal */}
      <ReviewModal
        open={reviewModalOpen}
        hostelId={hostel._id}
        hostelName={hostel.name}
        onClose={() => setReviewModalOpen(false)}
        onSuccess={fetchHostelData}
      />

    </div>
  );
};
