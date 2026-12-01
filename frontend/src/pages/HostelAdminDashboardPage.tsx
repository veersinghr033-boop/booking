import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { hostelApi, roomApi, bookingApi, dashboardApi } from '../services/api';
import { Hostel, Room, Booking } from '../types';
import {
  Building2,
  Bed,
  Users,
  CheckCircle2,
  XCircle,
  Plus,
  Edit,
  Trash2,
  DollarSign,
  TrendingUp,
  Clock,
  Phone,
  Mail,
  Upload,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import {
  Tabs,
  Button,
  Tag,
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  message,
  Popconfirm,
  Spin,
  Empty,
  Alert,
} from 'antd';
import dayjs from 'dayjs';
import { useLiveRefresh } from '../hooks/useLiveRefresh';
import { TABLE_PAGE_SIZE, TablePagination } from '../components/TablePagination';

export const HostelAdminDashboardPage: React.FC = () => {
  const { user } = useAuth();

  const [hostel, setHostel] = useState<Hostel | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingPage, setBookingPage] = useState(1);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Room modal
  const [roomModalOpen, setRoomModalOpen] = useState<boolean>(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [roomForm] = Form.useForm();
  const [savingRoom, setSavingRoom] = useState<boolean>(false);

  // Hostel Edit Modal
  const [hostelModalOpen, setHostelModalOpen] = useState<boolean>(false);
  const [hostelForm] = Form.useForm();
  const [savingHostel, setSavingHostel] = useState<boolean>(false);
  const [registrationForm] = Form.useForm();
  const [submittingRegistration, setSubmittingRegistration] = useState<boolean>(false);

  // Reject booking modal
  const [rejectModalOpen, setRejectModalOpen] = useState<boolean>(false);
  const [selectedBookingForReject, setSelectedBookingForReject] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('');

  const fetchHostelAdminData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const [dashRes, hostelRes, bookingsRes] = await Promise.all([
        dashboardApi.getHostelAdminStats(),
        hostelApi.getMyHostel(),
        bookingApi.getHostelBookings(),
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
    } catch (err) {
      console.error(err);
      if (!silent) message.error('Failed to load hostel administration dashboard');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchHostelAdminData();
  }, []);

  useEffect(() => {
    const lastPage = Math.max(1, Math.ceil(bookings.length / TABLE_PAGE_SIZE));
    setBookingPage((currentPage) => Math.min(currentPage, lastPage));
  }, [bookings.length]);

  useLiveRefresh(() => fetchHostelAdminData(true), 30000);

  // Room create / edit
  const handleOpenRoomModal = (room?: Room) => {
    if (room) {
      setEditingRoom(room);
      roomForm.setFieldsValue({
        roomNumber: room.roomNumber,
        floor: room.floor,
        roomType: room.roomType,
        capacity: room.capacity,
        pricePerMonth: room.pricePerMonth,
        pricePerDay: room.pricePerDay,
        amenities: room.amenities,
        description: room.description,
        status: room.status,
      });
    } else {
      setEditingRoom(null);
      roomForm.resetFields();
      roomForm.setFieldsValue({
        floor: 1,
        roomType: 'Double',
        capacity: 2,
        pricePerMonth: 8000,
        pricePerDay: 300,
        status: 'available',
        amenities: ['Attached Bathroom', 'High-Speed WiFi', 'Study Table', 'Wardrobe'],
      });
    }
    setRoomModalOpen(true);
  };

  const handleSaveRoom = async (values: any) => {
    if (!hostel) return;
    try {
      setSavingRoom(true);
      if (editingRoom) {
        const res = await roomApi.update(editingRoom._id, values);
        if (res.data.success) {
          message.success('Room updated successfully');
        }
      } else {
        const res = await roomApi.create({ ...values, hostelId: hostel._id });
        if (res.data.success) {
          message.success('Room added successfully');
        }
      }
      setRoomModalOpen(false);
      fetchHostelAdminData();
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed to save room');
    } finally {
      setSavingRoom(false);
    }
  };

  const handleDeleteRoom = async (roomId: string) => {
    try {
      const res = await roomApi.delete(roomId);
      if (res.data.success) {
        message.success('Room removed successfully');
        fetchHostelAdminData();
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Could not delete room');
    }
  };

  // Booking status changes
  const handleUpdateBookingStatus = async (
    bookingId: string,
    status: Booking['status'],
    rejectionReason?: string,
  ) => {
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
              : booking,
          ),
        );
        message.success(`Booking status changed to ${status}`);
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
      rejectReason.trim(),
    );
    if (!updated) return;
    setRejectModalOpen(false);
    setRejectReason('');
    setSelectedBookingForReject(null);
  };

  // Hostel profile edit
  const handleOpenHostelModal = () => {
    if (!hostel) return;
    hostelForm.setFieldsValue({
      name: hostel.name,
      description: hostel.description,
      address: hostel.address,
      city: hostel.city,
      state: hostel.state,
      pincode: hostel.pincode,
      genderType: hostel.genderType,
      startingPrice: hostel.startingPrice,
      contactPhone: hostel.contactPhone,
      contactEmail: hostel.contactEmail,
      mealIncluded: hostel.mealIncluded,
      rules: hostel.rules.join('\n'),
      amenities: hostel.amenities,
    });
    setHostelModalOpen(true);
  };

  const handleSaveHostel = async (values: any) => {
    if (!hostel) return;
    try {
      setSavingHostel(true);
      const payload = {
        ...values,
        rules: values.rules ? values.rules.split('\n').filter(Boolean) : hostel.rules,
      };
      const res = await hostelApi.update(hostel._id, payload);
      if (res.data.success) {
        message.success('Hostel details updated successfully');
        setHostelModalOpen(false);
        fetchHostelAdminData();
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed to update hostel');
    } finally {
      setSavingHostel(false);
    }
  };

  const handleRegisterHostel = async (values: any) => {
    try {
      setSubmittingRegistration(true);
      const res = await hostelApi.create({
        ...values,
        contactPhone: values.contactPhone || user?.phone,
        contactEmail: values.contactEmail || user?.email,
      });

      if (res.data.success) {
        setHostel(res.data.hostel);
        message.success('Hostel registration submitted for Super Admin approval');
        fetchHostelAdminData();
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed to submit hostel registration');
    } finally {
      setSubmittingRegistration(false);
    }
  };

  const getStatusTag = (status: string) => {
    switch (status) {
      case 'Confirmed':
        return <Tag color="success">CONFIRMED</Tag>;
      case 'Pending':
        return <Tag color="warning">PENDING APPROVAL</Tag>;
      case 'Approved':
        return <Tag color="processing">APPROVED — AWAITING PAYMENT</Tag>;
      case 'CheckedIn':
        return <Tag color="blue">CHECKED IN</Tag>;
      case 'Completed':
        return <Tag color="processing">CHECKED OUT (COMPLETED)</Tag>;
      case 'Cancelled':
        return <Tag color="error">CANCELLED</Tag>;
      case 'Rejected':
        return <Tag color="default">DECLINED</Tag>;
      default:
        return <Tag>{status}</Tag>;
    }
  };

  const firstBookingIndex = (bookingPage - 1) * TABLE_PAGE_SIZE;
  const visibleBookings = bookings.slice(
    firstBookingIndex,
    firstBookingIndex + TABLE_PAGE_SIZE,
  );

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  if (!hostel) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <Building2 className="w-6 h-6 text-indigo-600" />
            <h1 className="text-2xl font-black text-slate-900">Register Your Hostel</h1>
          </div>
          <p className="text-sm text-slate-600 mb-5">
            Enter your hostel details. They will be saved as a pending request and published after Super Admin approval.
          </p>
          <Alert
            type="info"
            showIcon
            message="Approval required"
            description="Your hostel will not appear in public listings until it is approved."
            className="mb-6"
          />

          <Form
            form={registrationForm}
            layout="vertical"
            onFinish={handleRegisterHostel}
            initialValues={{ genderType: 'coed', startingPrice: 5000 }}
          >
            <Form.Item
              label="Hostel Name"
              name="name"
              rules={[{ required: true, message: 'Please enter the hostel name' }]}
            >
              <Input placeholder="e.g. Green Valley Hostel" />
            </Form.Item>
            <Form.Item
              label="Description"
              name="description"
              rules={[{ required: true, message: 'Please describe your hostel' }]}
            >
              <Input.TextArea rows={4} placeholder="Describe the facilities and accommodation" />
            </Form.Item>
            <Form.Item
              label="Street Address"
              name="address"
              rules={[{ required: true, message: 'Please enter the hostel address' }]}
            >
              <Input />
            </Form.Item>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Form.Item
                label="City"
                name="city"
                rules={[{ required: true, message: 'Please enter the city' }]}
              >
                <Input />
              </Form.Item>
              <Form.Item
                label="State"
                name="state"
                rules={[{ required: true, message: 'Please enter the state' }]}
              >
                <Input />
              </Form.Item>
              <Form.Item
                label="Pincode"
                name="pincode"
                rules={[{ required: true, message: 'Please enter the pincode' }]}
              >
                <Input />
              </Form.Item>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Form.Item label="Hostel Type" name="genderType">
                <Select
                  options={[
                    { value: 'boys', label: 'Boys' },
                    { value: 'girls', label: 'Girls' },
                    { value: 'coed', label: 'Co-ed' },
                  ]}
                />
              </Form.Item>
              <Form.Item label="Starting Monthly Price (₹)" name="startingPrice">
                <Input type="number" min={0} />
              </Form.Item>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Form.Item label="Contact Phone" name="contactPhone">
                <Input placeholder={user?.phone || 'Phone number'} />
              </Form.Item>
              <Form.Item label="Contact Email" name="contactEmail">
                <Input type="email" placeholder={user?.email || 'Email address'} />
              </Form.Item>
            </div>
            <Button
              type="primary"
              htmlType="submit"
              loading={submittingRegistration}
              className="rounded-xl bg-indigo-600 font-bold"
            >
              Submit for Approval
            </Button>
          </Form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Header Banner */}
      <div className="bg-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold uppercase tracking-wider">
              Hostel Admin Control Center
            </span>
            {hostel?.status === 'approved' ? (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                ● Live on Platform
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold">
                ● Pending Approval by Super Admin
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">{hostel?.name || 'My Hostel'}</h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            {hostel?.address}, {hostel?.city} · Managed by {user?.name}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            type="default"
            onClick={handleOpenHostelModal}
            className="rounded-xl font-bold bg-slate-800 text-slate-200 hover:text-white border-slate-700 hover:border-slate-500"
          >
            Edit Profile & Rules
          </Button>
          <Button
            type="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => handleOpenRoomModal()}
            className="rounded-xl font-bold bg-indigo-600 hover:bg-indigo-700 shadow-md"
          >
            Add New Room
          </Button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <Bed className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-slate-400 block font-medium">Total Rooms</span>
              <span className="text-xl font-black text-slate-800">{rooms.length}</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-slate-400 block font-medium">Total Beds</span>
              <span className="text-xl font-black text-slate-800">{stats?.rooms?.capacity || 0}</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-slate-400 block font-medium">Occupancy</span>
              <span className="text-xl font-black text-emerald-600">
                {stats?.rooms?.occupancyRate || 0}%
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-slate-400 block font-medium">Pending Requests</span>
              <span className="text-xl font-black text-amber-600">
                {stats?.bookings?.pending || 0}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm col-span-2 md:col-span-1">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center font-bold">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-slate-400 block font-medium">Total Revenue</span>
              <span className="text-xl font-black text-indigo-700">
                ₹{(stats?.revenue?.total || 0).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Tabs */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
        <Tabs
          defaultActiveKey="bookings"
          items={[
            {
              key: 'bookings',
              label: <span className="font-bold text-sm px-2">Booking Requests & Operations ({bookings.length})</span>,
              children: (
                <div className="space-y-4 pt-2">
                  {bookings.length === 0 ? (
                    <Empty description="No booking requests received yet" className="py-12" />
                  ) : (
                    <>
                      <div className="overflow-x-auto rounded-xl border border-slate-200">
                        <table className="w-full min-w-[1150px] table-fixed text-left text-sm">
                        <thead className="bg-slate-50">
                          <tr className="border-b border-slate-200 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                            <th className="w-[13%] py-3 px-3">Booking ID</th>
                            <th className="w-[18%] py-3 px-3">Student Details</th>
                            <th className="w-[15%] py-3 px-3">Room</th>
                            <th className="w-[16%] py-3 px-3">Stay Dates</th>
                            <th className="w-[10%] py-3 px-3">Total Rent</th>
                            <th className="w-[14%] py-3 px-3">Status</th>
                            <th className="w-[14%] py-3 px-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {visibleBookings.map((b) => (
                            <tr key={b._id} className="align-middle transition-colors hover:bg-indigo-50/40">
                              <td className="py-4 px-3 font-mono text-xs font-bold text-indigo-600">
                                #{b.bookingId}
                              </td>
                              <td className="py-4 px-3">
                                <span className="font-bold text-slate-900 block">
                                  {b.studentDetails?.name}
                                </span>
                                <span className="text-[11px] text-slate-500 block">
                                  {b.studentDetails?.phone} · {b.studentDetails?.college || 'Student'}
                                </span>
                              </td>
                              <td className="py-4 px-3 font-medium text-slate-800">
                                Room {b.roomId?.roomNumber || 'N/A'} ({b.roomId?.roomType})
                                {b.bedNumbers?.length
                                  ? ` · Beds ${b.bedNumbers.join(', ')}`
                                  : b.bedNumber
                                  ? ` · Bed ${b.bedNumber}`
                                  : ''}
                              </td>
                              <td className="py-4 px-3 text-xs text-slate-600">
                                {dayjs(b.checkInDate).format('DD MMM')} to {dayjs(b.checkOutDate).format('DD MMM YYYY')} ({b.totalDays}d)
                              </td>
                              <td className="py-4 px-3 font-bold text-slate-900">
                                ₹{b.totalAmount.toLocaleString()}
                                <span className="block text-[10px] text-slate-400 font-normal">
                                  {b.paymentStatus === 'Paid' ? '● Paid' : '○ Unpaid'}
                                </span>
                              </td>
                              <td className="py-4 px-3">{getStatusTag(b.status)}</td>
                              <td className="py-4 px-3 text-right space-x-1.5 whitespace-nowrap">
                                {b.status === 'Pending' && (
                                  <>
                                    <Button
                                      size="small"
                                      type="primary"
                                      onClick={() => handleUpdateBookingStatus(b._id, 'Approved')}
                                      className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-bold"
                                    >
                                      Approve
                                    </Button>
                                    <Button
                                      size="small"
                                      danger
                                      onClick={() => {
                                        setSelectedBookingForReject(b._id);
                                        setRejectReason('');
                                        setRejectModalOpen(true);
                                      }}
                                      className="rounded-lg text-xs font-bold"
                                    >
                                      Reject
                                    </Button>
                                  </>
                                )}

                                {b.status === 'Confirmed' && b.paymentStatus === 'Paid' && (
                                  b.checkInActual ? (
                                    <Button
                                      size="small"
                                      onClick={() => handleUpdateBookingStatus(b._id, 'Completed')}
                                      className="rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border-emerald-200"
                                    >
                                      Mark Check-Out
                                    </Button>
                                  ) : (
                                    <Button
                                      size="small"
                                      onClick={() => handleUpdateBookingStatus(b._id, 'CheckedIn')}
                                      className="rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border-indigo-200"
                                    >
                                      Mark Checked-In
                                    </Button>
                                  )
                                )}

                                {b.status === 'CheckedIn' && (
                                  <Button
                                    size="small"
                                    onClick={() => handleUpdateBookingStatus(b._id, 'Completed')}
                                    className="rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border-emerald-200"
                                  >
                                    Mark Check-Out
                                  </Button>
                                )}

                                {b.status === 'Approved' && (
                                  <span className="text-xs text-slate-400">Waiting for student payment</span>
                                )}

                                {b.status === 'Confirmed' && b.paymentStatus !== 'Paid' && (
                                  <span className="text-xs text-slate-400">Waiting for payment</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      </div>
                      <TablePagination
                        currentPage={bookingPage}
                        total={bookings.length}
                        itemLabel="bookings"
                        onChange={setBookingPage}
                      />
                    </>
                  )}
                </div>
              ),
            },
            {
              key: 'rooms',
              label: <span className="font-bold text-sm px-2">Room Inventory ({rooms.length})</span>,
              children: (
                <div className="space-y-4 pt-2">
                  <div className="flex justify-between items-center mb-4">
                    <p className="text-xs text-slate-500">
                      Manage room identifiers, sharing capacity, bed availability, and pricing.
                    </p>
                    <Button
                      type="primary"
                      icon={<Plus className="w-4 h-4" />}
                      onClick={() => handleOpenRoomModal()}
                      className="rounded-xl bg-indigo-600"
                    >
                      Add Room
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {rooms.map((room) => (
                      <div
                        key={room._id}
                        className="p-5 rounded-2xl border border-slate-200 bg-white shadow-sm flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-lg font-black text-slate-900">
                              Room {room.roomNumber}
                            </span>
                            <Tag color={room.status === 'available' ? 'green' : 'orange'}>
                              {room.status.toUpperCase()}
                            </Tag>
                          </div>
                          <p className="text-xs text-slate-500 mb-3">
                            Floor {room.floor} · {room.roomType} Sharing ({room.capacity} Beds)
                          </p>

                          <div className="text-xs text-slate-600 space-y-1 bg-slate-50 p-2.5 rounded-xl border border-slate-100 mb-3">
                            <div className="flex justify-between">
                              <span>Monthly Rent:</span>
                              <span className="font-bold text-slate-900">₹{room.pricePerMonth}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Daily Equivalent:</span>
                              <span className="font-bold text-slate-900">₹{room.pricePerDay}</span>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1 mb-4">
                            {room.amenities.slice(0, 3).map((a, i) => (
                              <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                                {a}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                          <Button
                            size="small"
                            icon={<Edit className="w-3.5 h-3.5" />}
                            onClick={() => handleOpenRoomModal(room)}
                            className="rounded-lg"
                          >
                            Edit
                          </Button>
                          <Popconfirm
                            title="Delete Room?"
                            description="Make sure there are no pending or confirmed bookings in this room."
                            onConfirm={() => handleDeleteRoom(room._id)}
                            okText="Yes, Delete"
                            cancelText="Cancel"
                            okButtonProps={{ danger: true }}
                          >
                            <Button size="small" danger icon={<Trash2 className="w-3.5 h-3.5" />} className="rounded-lg" />
                          </Popconfirm>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ),
            },
          ]}
        />
      </div>

      {/* Add / Edit Room Modal */}
      <Modal
        open={roomModalOpen}
        onCancel={() => setRoomModalOpen(false)}
        footer={null}
        title={editingRoom ? `Edit Room ${editingRoom.roomNumber}` : 'Add New Room'}
        width={560}
        centered
      >
        <Form form={roomForm} layout="vertical" onFinish={handleSaveRoom} className="pt-2">
          <div className="grid grid-cols-2 gap-3">
            <Form.Item
              name="roomNumber"
              label="Room Number / Identifier"
              rules={[{ required: true, message: 'Room number required' }]}
            >
              <Input placeholder="e.g. 101, A-204" />
            </Form.Item>
            <Form.Item name="floor" label="Floor Number">
              <InputNumber min={0} className="w-full" />
            </Form.Item>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Form.Item
              name="roomType"
              label="Room Sharing Type"
              rules={[{ required: true }]}
            >
              <Select
                options={[
                  { value: 'Single', label: 'Single Private' },
                  { value: 'Double', label: 'Double Sharing' },
                  { value: 'Triple', label: 'Triple Sharing' },
                  { value: 'Dormitory', label: 'Dormitory' },
                ]}
              />
            </Form.Item>
            <Form.Item
              name="capacity"
              label="Total Beds / Capacity"
              rules={[{ required: true }]}
            >
              <InputNumber min={1} max={10} className="w-full" />
            </Form.Item>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Form.Item
              name="pricePerMonth"
              label="Price Per Month per Bed (₹)"
              rules={[{ required: true }]}
            >
              <InputNumber min={1000} step={500} className="w-full" />
            </Form.Item>
            <Form.Item
              name="pricePerDay"
              label="Price Per Day per Bed (₹)"
              rules={[{ required: true }]}
            >
              <InputNumber min={50} step={50} className="w-full" />
            </Form.Item>
          </div>

          <Form.Item name="status" label="Availability Status">
            <Select
              options={[
                { value: 'available', label: 'Available for Booking' },
                { value: 'occupied', label: 'Fully Occupied' },
                { value: 'maintenance', label: 'Under Maintenance' },
              ]}
            />
          </Form.Item>

          <Form.Item name="amenities" label="Room Amenities">
            <Select
              mode="tags"
              placeholder="Add amenities"
              options={[
                { value: 'Attached Bathroom', label: 'Attached Bathroom' },
                { value: 'Air Conditioning', label: 'Air Conditioning' },
                { value: 'Study Table & Chair', label: 'Study Table & Chair' },
                { value: 'Wardrobe', label: 'Wardrobe' },
                { value: 'High-Speed WiFi', label: 'High-Speed WiFi' },
                { value: 'Balcony', label: 'Balcony' },
              ]}
            />
          </Form.Item>

          <Form.Item name="description" label="Short Description">
            <Input.TextArea rows={2} placeholder="Ventilation, lighting, storage details..." />
          </Form.Item>

          <div className="flex justify-end gap-2 pt-2">
            <Button onClick={() => setRoomModalOpen(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={savingRoom} className="bg-indigo-600">
              Save Room
            </Button>
          </div>
        </Form>
      </Modal>

      {/* Edit Hostel Profile Modal */}
      <Modal
        open={hostelModalOpen}
        onCancel={() => setHostelModalOpen(false)}
        footer={null}
        title="Edit Hostel Details & House Rules"
        width={680}
        centered
      >
        <Form form={hostelForm} layout="vertical" onFinish={handleSaveHostel} className="pt-2">
          <Form.Item name="name" label="Hostel Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>

          <div className="grid grid-cols-2 gap-3">
            <Form.Item name="genderType" label="Gender Category">
              <Select
                options={[
                  { value: 'boys', label: 'Boys Only' },
                  { value: 'girls', label: 'Girls Only' },
                  { value: 'coed', label: 'Co-ed Living' },
                ]}
              />
            </Form.Item>
            <Form.Item name="startingPrice" label="Starting Price / Month (₹)">
              <InputNumber min={1000} className="w-full" />
            </Form.Item>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Form.Item name="contactPhone" label="Contact Phone">
              <Input />
            </Form.Item>
            <Form.Item name="contactEmail" label="Contact Email">
              <Input />
            </Form.Item>
          </div>

          <Form.Item name="address" label="Full Address">
            <Input />
          </Form.Item>

          <div className="grid grid-cols-3 gap-3">
            <Form.Item name="city" label="City">
              <Input />
            </Form.Item>
            <Form.Item name="state" label="State">
              <Input />
            </Form.Item>
            <Form.Item name="pincode" label="Pincode">
              <Input />
            </Form.Item>
          </div>

          <Form.Item name="description" label="Hostel Description">
            <Input.TextArea rows={3} />
          </Form.Item>

          <Form.Item name="rules" label="House Rules (One per line)">
            <Input.TextArea rows={3} placeholder="Enter each rule on a new line..." />
          </Form.Item>

          <div className="flex justify-end gap-2 pt-2">
            <Button onClick={() => setHostelModalOpen(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={savingHostel} className="bg-indigo-600">
              Save Changes
            </Button>
          </div>
        </Form>
      </Modal>

      {/* Reject Booking Modal */}
      <Modal
        open={rejectModalOpen}
        onCancel={() => setRejectModalOpen(false)}
        title="Decline Booking Request"
        onOk={handleRejectBooking}
        okText="Decline Booking"
        okButtonProps={{ danger: true, disabled: !rejectReason.trim() }}
      >
        <p className="text-xs text-slate-500 mb-3">
          Please provide a reason to notify the student why their booking could not be accommodated:
        </p>
        <Input.TextArea
          rows={3}
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="e.g. Room undergoing unexpected maintenance, or gender category mismatch..."
        />
      </Modal>

    </div>
  );
};
