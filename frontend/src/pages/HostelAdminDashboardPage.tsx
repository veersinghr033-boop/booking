import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  hostelApi,
  roomApi,
  bookingApi,
  dashboardApi,
  paymentApi,
} from '../services/api';
import { Hostel, Room, Booking, Payment, HostelFormValues } from '../types';
import { BookingBreakdown, RevenuePoint } from '../components/AdminAnalyticsSection';
import { ReceiptModal } from '../components/ReceiptModal';
import { BookingsTab } from '../components/hostel-admin/BookingsTab';
import { RoomsTab } from '../components/hostel-admin/RoomsTab';
import { PropertyTab } from '../components/hostel-admin/PropertyTab';
import { PaymentsTab } from '../components/hostel-admin/PaymentsTab';
import { BookingDetailsDrawer } from '../components/hostel-admin/BookingDetailsDrawer';
import { HostelDashboardHeader } from '../components/hostel-admin/HostelDashboardHeader';
import { HostelDashboardStats } from '../components/hostel-admin/HostelDashboardStats';
import { HostelProfileModal } from '../components/hostel-admin/HostelProfileModal';
import { HostelRegistrationForm } from '../components/hostel-admin/HostelRegistrationForm';
import { RejectBookingModal } from '../components/hostel-admin/RejectBookingModal';
import { RoomFormModal } from '../components/hostel-admin/RoomFormModal';
import { Bed, Calendar, CreditCard, Image as ImageIcon } from 'lucide-react';
import { App as AntdApp, Spin, Tabs } from 'antd';
import dayjs from 'dayjs';
import { useLiveRefresh } from '../hooks/useLiveRefresh';
import { TABLE_PAGE_SIZE } from '../components/TablePagination';

export const HostelAdminDashboardPage: React.FC = () => {
  const { message } = AntdApp.useApp();
  const { user } = useAuth();

  const [hostel, setHostel] = useState<Hostel | null>(null);
  const isReadOnly = hostel?.status === 'rejected';
  const [rooms, setRooms] = useState<Room[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<string>('bookings');

  // Pagination & Filters
  const [bookingPage, setBookingPage] = useState(1);
  const [paymentPage, setPaymentPage] = useState(1);
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<string>('all');
  const [roomTypeFilter, setRoomTypeFilter] = useState<string>('all');
  const [roomStatusFilter, setRoomStatusFilter] = useState<string>('all');
  const [paymentSearch, setPaymentSearch] = useState('');

  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const [roomModalOpen, setRoomModalOpen] = useState<boolean>(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [savingRoom, setSavingRoom] = useState<boolean>(false);

  // Hostel Edit & Registration Forms
  const [hostelModalOpen, setHostelModalOpen] = useState<boolean>(false);
  const [savingHostel, setSavingHostel] = useState<boolean>(false);
  const [submittingRegistration, setSubmittingRegistration] = useState<boolean>(false);

  // Image Upload States
  const [uploadingHostelImages, setUploadingHostelImages] = useState<boolean>(false);
  const [hostelUploadAsMain, setHostelUploadAsMain] = useState<boolean>(false);
  const [deletingHostelPhotoIndex, setDeletingHostelPhotoIndex] = useState<number | null>(null);
  const [uploadingRoomId, setUploadingRoomId] = useState<string | null>(null);
  const hostelFileInputRef = useRef<HTMLInputElement | null>(null);
  const roomFileInputRef = useRef<HTMLInputElement | null>(null);
  const [targetRoomForUpload, setTargetRoomForUpload] = useState<string | null>(null);

  // Student / Booking Details Drawer
  const [selectedBookingDetail, setSelectedBookingDetail] = useState<Booking | null>(null);

  // Reject booking modal
  const [rejectModalOpen, setRejectModalOpen] = useState<boolean>(false);
  const [selectedBookingForReject, setSelectedBookingForReject] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('');

  // Receipt Modal
  const [receiptData, setReceiptData] = useState<any | null>(null);
  const [receiptModalOpen, setReceiptModalOpen] = useState<boolean>(false);

  const fetchHostelAdminData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      else setRefreshing(true);

      const [dashRes, hostelRes, bookingsRes, paymentsRes] = await Promise.all([
        dashboardApi.getHostelAdminStats(),
        hostelApi.getMyHostel(),
        bookingApi.getHostelBookings(),
        paymentApi.getHistory(),
      ]);

      if (dashRes.data.success && dashRes.data.hasHostel) {
        setStats(dashRes.data.stats);
      }
      if (hostelRes.data.success) {
        setHostel(hostelRes.data.hostel);
        setRooms(hostelRes.data.rooms || []);
      }
      if (bookingsRes.data.success) {
        setBookings(bookingsRes.data.bookings || []);
      }
      if (paymentsRes.data.success) {
        setPayments(paymentsRes.data.payments || []);
      }
    } catch (err) {
      console.error(err);
      if (!silent) message.error('Failed to load hostel administration dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const ensureHostelWritable = () => {
    if (!isReadOnly) return true;
    message.error('Your hostel was rejected. This dashboard is read-only.');
    return false;
  };

  useEffect(() => {
    fetchHostelAdminData();
  }, []);

  useLiveRefresh(() => fetchHostelAdminData(true), 30000);

  useEffect(() => {
    if (!isReadOnly) return;
    setRoomModalOpen(false);
    setHostelModalOpen(false);
    setRejectModalOpen(false);
  }, [isReadOnly]);

  // Filtered bookings, rooms, payments
  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (bookingStatusFilter !== 'all' && b.status !== bookingStatusFilter) return false;
      if (!q) return true;
      return (
        b.bookingId?.toLowerCase().includes(q) ||
        b.studentDetails?.name?.toLowerCase().includes(q) ||
        b.studentDetails?.phone?.toLowerCase().includes(q) ||
        b.roomId?.roomNumber?.toLowerCase().includes(q)
      );
    });
  }, [bookings, bookingSearch, bookingStatusFilter]);

  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      if (roomTypeFilter !== 'all' && r.roomType !== roomTypeFilter) return false;
      if (roomStatusFilter !== 'all' && r.status !== roomStatusFilter) return false;
      return true;
    });
  }, [rooms, roomTypeFilter, roomStatusFilter]);

  const filteredPayments = useMemo(() => {
    const q = paymentSearch.trim().toLowerCase();
    return payments.filter((p) => {
      if (!q) return true;
      const studentName = typeof p.studentId === 'object' ? (p.studentId as any)?.name || '' : '';
      return (
        p.receiptNumber?.toLowerCase().includes(q) ||
        p.transactionId?.toLowerCase().includes(q) ||
        studentName.toLowerCase().includes(q)
      );
    });
  }, [payments, paymentSearch]);

  // Compute monthly revenue chart from hostel payments
  const hostelRevenueChart: RevenuePoint[] = useMemo(() => {
    const map = new Map<string, { name: string; revenue: number; transactions: number; sortKey: number }>();
    payments
      .filter((p) => p.status === 'Paid')
      .forEach((p) => {
        const dt = dayjs(p.paidAt || p.createdAt);
        const key = dt.format('YYYY-MM');
        const label = dt.format('MMM YYYY');
        const current = map.get(key) || {
          name: label,
          revenue: 0,
          transactions: 0,
          sortKey: dt.year() * 100 + dt.month(),
        };
        current.revenue += p.amount || 0;
        current.transactions += 1;
        map.set(key, current);
      });
    return Array.from(map.values())
      .sort((a, b) => a.sortKey - b.sortKey)
      .slice(-6);
  }, [payments]);

  useEffect(() => {
    setBookingPage(1);
  }, [bookingSearch, bookingStatusFilter]);

  useEffect(() => {
    setPaymentPage(1);
  }, [paymentSearch]);

  // Room create / edit
  const handleOpenRoomModal = (room?: Room) => {
    if (!ensureHostelWritable()) return;
    setEditingRoom(room || null);
    setRoomModalOpen(true);
  };

  const handleSaveRoom = async (values: any) => {
    if (!hostel || !ensureHostelWritable()) return;
    try {
      setSavingRoom(true);
      const { mainImage, ...roomValues } = values;
      let roomId: string;

      if (editingRoom) {
        const res = await roomApi.update(editingRoom._id, roomValues);
        if (!res.data.success) {
          message.error(res.data.message || 'Failed to update room');
          return;
        }
        roomId = editingRoom._id;
      } else {
        const res = await roomApi.create({ ...roomValues, hostelId: hostel._id });
        if (!res.data.success || !res.data.room?._id) {
          message.error(res.data.message || 'Failed to create room');
          return;
        }
        roomId = res.data.room._id;
      }

      let imageUploadError: string | null = null;
      if (mainImage) {
        const formData = new FormData();
        formData.append('images', mainImage);
        formData.append('primary', 'true');

        try {
          const imageRes = await roomApi.uploadImages(roomId, formData);
          if (!imageRes.data.success) {
            imageUploadError = imageRes.data.message || 'Image upload failed';
          }
        } catch (err: any) {
          imageUploadError = err.response?.data?.message || err.message || 'Image upload failed';
        }
      }

      if (imageUploadError) {
        message.error(`Room saved, but the main photo could not be uploaded: ${imageUploadError}`);
      } else {
        message.success(editingRoom ? 'Room updated successfully' : 'Room added successfully');
      }
      setRoomModalOpen(false);
      fetchHostelAdminData(true);
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed to save room');
    } finally {
      setSavingRoom(false);
    }
  };

  const handleDeleteRoom = async (roomId: string) => {
    if (!ensureHostelWritable()) return;
    try {
      const res = await roomApi.delete(roomId);
      if (res.data.success) {
        message.success('Room removed successfully');
        fetchHostelAdminData(true);
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Could not delete room');
    }
  };

  // Image Uploads
  const handleUploadHostelPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!hostel || !ensureHostelWritable() || !e.target.files || e.target.files.length === 0) {
      return;
    }
    const formData = new FormData();
    Array.from(e.target.files).forEach((file) => {
      formData.append('images', file);
    });
    formData.append('primary', String(hostelUploadAsMain));

    try {
      setUploadingHostelImages(true);
      const res = await hostelApi.uploadImages(hostel._id, formData);
      if (res.data.success) {
        message.success('Hostel images uploaded successfully');
        fetchHostelAdminData(true);
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Image upload failed');
    } finally {
      setUploadingHostelImages(false);
      setHostelUploadAsMain(false);
      e.target.value = '';
    }
  };

  const openHostelPhotoPicker = (asMain = false) => {
    setHostelUploadAsMain(asMain);
    hostelFileInputRef.current?.click();
  };

  const handleDeleteHostelPhoto = async (imageIndex: number) => {
    if (!hostel || !ensureHostelWritable()) return;

    try {
      setDeletingHostelPhotoIndex(imageIndex);
      const res = await hostelApi.deleteImage(hostel._id, imageIndex);
      if (res.data.success) {
        message.success(
          res.data.cloudinaryDeleted
            ? 'Hostel photo deleted from the gallery and Cloudinary'
            : 'Hostel photo removed from the gallery; the Cloudinary asset is shared, unmanaged, or already absent'
        );
        fetchHostelAdminData(true);
      } else {
        message.error(res.data.message || 'Failed to delete hostel photo');
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed to delete hostel photo');
    } finally {
      setDeletingHostelPhotoIndex(null);
    }
  };

  const handleUploadRoomPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (
      !ensureHostelWritable() ||
      !targetRoomForUpload ||
      !e.target.files ||
      e.target.files.length === 0
    ) {
      return;
    }
    const formData = new FormData();
    Array.from(e.target.files).forEach((file) => {
      formData.append('images', file);
    });

    try {
      setUploadingRoomId(targetRoomForUpload);
      const res = await roomApi.uploadImages(targetRoomForUpload, formData);
      if (res.data.success) {
        message.success('Room images uploaded successfully');
        fetchHostelAdminData(true);
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Room image upload failed');
    } finally {
      setUploadingRoomId(null);
      setTargetRoomForUpload(null);
      e.target.value = '';
    }
  };

  // Booking status changes
  const handleUpdateBookingStatus = async (
    bookingId: string,
    status: Booking['status'],
    rejectionReason?: string
  ) => {
    if (!ensureHostelWritable()) return false;
    try {
      const payload = { status, ...(rejectionReason ? { rejectionReason } : {}) };
      const res = await bookingApi.updateStatus(bookingId, payload);
      if (res.data.success) {
        const updatedBooking = res.data.booking;
        setBookings((currentBookings) =>
          currentBookings.map((booking) =>
            booking._id === bookingId
              ? {
                  ...booking,
                  status: updatedBooking.status,
                  rejectionReason: updatedBooking.rejectionReason,
                  checkInActual: updatedBooking.checkInActual,
                  checkOutActual: updatedBooking.checkOutActual,
                }
              : booking
          )
        );
        message.success(`Booking status changed to ${status}`);
        fetchHostelAdminData(true);
        return true;
      }
      return false;
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed to update status');
      return false;
    }
  };

  const handleRejectBooking = async () => {
    if (!selectedBookingForReject) return;
    if (!rejectReason.trim()) {
      message.error('A rejection reason is required');
      return;
    }
    const updated = await handleUpdateBookingStatus(
      selectedBookingForReject,
      'Rejected',
      rejectReason.trim()
    );
    if (!updated) return;
    setRejectModalOpen(false);
    setRejectReason('');
    setSelectedBookingForReject(null);
  };

  // Hostel profile edit
  const handleOpenHostelModal = () => {
    if (!hostel || !ensureHostelWritable()) return;
    setHostelModalOpen(true);
  };

  const handleSaveHostel = async (values: HostelFormValues) => {
    if (!hostel || !ensureHostelWritable()) return;
    try {
      setSavingHostel(true);
      const { coordinates, ...formValues } = values;
      const payload = {
        ...formValues,
        latitude: coordinates?.latitude ?? null,
        longitude: coordinates?.longitude ?? null,
        rules: Array.isArray(values.rules)
          ? values.rules
          : values.rules
          ? values.rules.split('\n').filter(Boolean)
          : hostel.rules,
      };
      const res = await hostelApi.update(hostel._id, payload);
      if (res.data.success) {
        if (res.data.preservedAmenities?.length) {
          message.warning(
            `Hostel details updated. These amenities remain because rooms use them: ${res.data.preservedAmenities.join(', ')}`
          );
        } else {
          message.success('Hostel details updated successfully');
        }
        setHostelModalOpen(false);
        fetchHostelAdminData(true);
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed to update hostel');
    } finally {
      setSavingHostel(false);
    }
  };

  const handleRegisterHostel = async (values: HostelFormValues) => {
    if (!ensureHostelWritable()) return;
    try {
      setSubmittingRegistration(true);
      const { coordinates, ...formValues } = values;
      const res = await hostelApi.create({
        ...formValues,
        latitude: coordinates?.latitude ?? null,
        longitude: coordinates?.longitude ?? null,
        contactPhone: values.contactPhone || user?.phone,
        contactEmail: values.contactEmail || user?.email,
      });

      if (res.data.success) {
        setHostel(res.data.hostel);
        message.success('Hostel registration submitted for Super Admin approval');
        fetchHostelAdminData(true);
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed to submit hostel registration');
    } finally {
      setSubmittingRegistration(false);
    }
  };

  const handleOpenReceipt = async (paymentId: string) => {
    try {
      const res = await paymentApi.getReceipt(paymentId);
      if (res.data.success) {
        setReceiptData(res.data.receipt);
        setReceiptModalOpen(true);
      }
    } catch (err) {
      message.error('Could not load receipt');
    }
  };

  const firstBookingIndex = (bookingPage - 1) * TABLE_PAGE_SIZE;
  const visibleBookings = filteredBookings.slice(
    firstBookingIndex,
    firstBookingIndex + TABLE_PAGE_SIZE
  );
  const analyticsBookings: BookingBreakdown = stats?.bookings || {
    total: bookings.length,
    pending: bookings.filter((booking) => booking.status === 'Pending').length,
    approved: bookings.filter((booking) => booking.status === 'Approved').length,
    confirmed: bookings.filter((booking) => booking.status === 'Confirmed').length,
    checkedIn: bookings.filter((booking) => booking.status === 'CheckedIn').length,
    completed: bookings.filter((booking) => booking.status === 'Completed').length,
    cancelled: bookings.filter((booking) => booking.status === 'Cancelled').length,
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  if (!hostel) {
    return (
      <HostelRegistrationForm
        phone={user?.phone}
        email={user?.email}
        submitting={submittingRegistration}
        onSubmit={handleRegisterHostel}
      />
    );
  }

  const pendingCount = bookings.filter((b) => b.status === 'Pending').length;
  const paidPaymentsCount = payments.filter((p) => p.status === 'Paid').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6 sm:space-y-8">
      {!isReadOnly && (
        <>
          <input
            ref={hostelFileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.svg"
             multiple={!hostelUploadAsMain}
            className="hidden"
            onChange={handleUploadHostelPhotos}
          />
          <input
            ref={roomFileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.svg"
            multiple
            className="hidden"
            onChange={handleUploadRoomPhotos}
          />
        </>
      )}

      <HostelDashboardHeader
        hostel={hostel}
        managerName={user?.name}
        refreshing={refreshing}
        onRefresh={() => fetchHostelAdminData(true)}
        onEditHostel={handleOpenHostelModal}
        onAddRoom={() => handleOpenRoomModal()}
      />
      <HostelDashboardStats
        rooms={rooms}
        bookings={bookings}
        stats={stats}
        paidPaymentsCount={paidPaymentsCount}
      />

      {/* Main Operations Tabs */}
      <div className="bg-white p-4 sm:p-7 rounded-3xl border border-slate-200 shadow-sm">
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: 'bookings',
              label: (
                <span className="font-bold text-xs sm:text-sm px-1 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" />
                  <span>Bookings ({bookings.length})</span>
                  {pendingCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[11px]">
                      {pendingCount}
                    </span>
                  )}
                </span>
              ),
              children: (
                <BookingsTab
                  bookings={filteredBookings}
                  visibleBookings={visibleBookings}
                  search={bookingSearch}
                  readOnly={isReadOnly}
                  onSearchChange={setBookingSearch}
                  statusFilter={bookingStatusFilter}
                  onStatusFilterChange={setBookingStatusFilter}
                  page={bookingPage}
                  onPageChange={setBookingPage}
                  onViewBooking={setSelectedBookingDetail}
                  onUpdateStatus={handleUpdateBookingStatus}
                  onRejectBooking={(bookingId) => {
                    setSelectedBookingForReject(bookingId);
                    setRejectReason('');
                    setRejectModalOpen(true);
                  }}
                />
              ),
            },
            {
              key: 'rooms',
              label: (
                <span className="font-bold text-xs sm:text-sm px-1 flex items-center gap-1.5">
                  <Bed className="w-4 h-4" />
                  <span>Rooms ({rooms.length})</span>
                </span>
              ),
              children: (
                <RoomsTab
                  rooms={filteredRooms}
                  typeFilter={roomTypeFilter}
                  onTypeFilterChange={setRoomTypeFilter}
                  statusFilter={roomStatusFilter}
                  onStatusFilterChange={setRoomStatusFilter}
                  readOnly={isReadOnly}
                  uploadingRoomId={uploadingRoomId}
                  onAddRoom={() => handleOpenRoomModal()}
                  onEditRoom={handleOpenRoomModal}
                  onDeleteRoom={handleDeleteRoom}
                  onUploadRoomPhoto={(roomId) => {
                    setTargetRoomForUpload(roomId);
                    roomFileInputRef.current?.click();
                  }}
                />
              ),
            },
            {
              key: 'property',
              label: (
                <span className="font-bold text-xs sm:text-sm px-1 flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4" />
                  <span>Property & Gallery</span>
                </span>
              ),
              children: (
                <PropertyTab
                  hostel={hostel}
                  uploadingImages={uploadingHostelImages}
                  deletingPhotoIndex={deletingHostelPhotoIndex}
                  readOnly={isReadOnly}
                  onUploadPhotos={() => openHostelPhotoPicker()}
                  onDeletePhoto={handleDeleteHostelPhoto}
                  onEditHostel={handleOpenHostelModal}
                />
              ),
            },
            {
              key: 'payments',
              label: (
                <span className="font-bold text-xs sm:text-sm px-1 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4" />
                  <span>Revenue & Payments ({payments.length})</span>
                </span>
              ),
              children: (
                <PaymentsTab
                  revenueChart={hostelRevenueChart}
                  bookings={analyticsBookings}
                  totalRevenue={stats?.revenue?.total || 0}
                  payments={filteredPayments}
                  paymentSearch={paymentSearch}
                  onPaymentSearchChange={setPaymentSearch}
                  page={paymentPage}
                  onPageChange={setPaymentPage}
                  onOpenReceipt={handleOpenReceipt}
                />
              ),
            },
          ]}
        />
      </div>

      <BookingDetailsDrawer
        booking={selectedBookingDetail}
        onClose={() => setSelectedBookingDetail(null)}
        onRefresh={() => fetchHostelAdminData(true)}
        readOnly={isReadOnly}
      />

      <RoomFormModal
        open={roomModalOpen && !isReadOnly}
        editingRoom={editingRoom}
        hostelAmenities={hostel.amenities}
        saving={savingRoom}
        onCancel={() => setRoomModalOpen(false)}
        onSubmit={handleSaveRoom}
      />

      <HostelProfileModal
        open={hostelModalOpen && !isReadOnly}
        hostel={hostel}
        saving={savingHostel}
        uploadingImages={uploadingHostelImages}
        onCancel={() => setHostelModalOpen(false)}
        onUploadMainPhoto={() => openHostelPhotoPicker(true)}
        onSubmit={handleSaveHostel}
      />

      <RejectBookingModal
        open={rejectModalOpen && !isReadOnly}
        reason={rejectReason}
        onReasonChange={setRejectReason}
        onCancel={() => setRejectModalOpen(false)}
        onSubmit={handleRejectBooking}
      />

      {/* Receipt Modal */}
      <ReceiptModal
        open={receiptModalOpen}
        receiptData={receiptData}
        onClose={() => setReceiptModalOpen(false)}
      />

    </div>
  );
};
