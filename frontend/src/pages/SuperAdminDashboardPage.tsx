import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { dashboardApi, hostelApi, userApi, bookingApi, paymentApi } from '../services/api';
import { Hostel, User, Booking, Payment } from '../types';
import {
  ShieldCheck,
  Building2,
  Users,
  Calendar,
  DollarSign,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
  Lock,
  Search,
  Eye,
  FileText,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import {
  Tabs,
  Button,
  Tag,
  Modal,
  Form,
  Input,
  message,
  Popconfirm,
  Spin,
  Empty,
  Select,
} from 'antd';
import dayjs from 'dayjs';
import { useLiveRefresh } from '../hooks/useLiveRefresh';
import { TABLE_PAGE_SIZE, TablePagination } from '../components/TablePagination';

export const SuperAdminDashboardPage: React.FC = () => {
  const { user } = useAuth();

  const [stats, setStats] = useState<any>(null);
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [hostelsPage, setHostelsPage] = useState(1);
  const [usersPage, setUsersPage] = useState(1);
  const [bookingsPage, setBookingsPage] = useState(1);
  const [loading, setLoading] = useState<boolean>(true);

  // Modals
  const [adminModalOpen, setAdminModalOpen] = useState<boolean>(false);
  const [adminForm] = Form.useForm();
  const [creatingAdmin, setCreatingAdmin] = useState<boolean>(false);

  // Hostel Approval Modal
  const [rejectModalOpen, setRejectModalOpen] = useState<boolean>(false);
  const [selectedHostelId, setSelectedHostelId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('');

  const fetchAdminData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const [statsRes, hostelsRes, usersRes, bookingsRes, paymentsRes] = await Promise.all([
        dashboardApi.getSuperAdminStats(),
        hostelApi.getAllForAdmin({ limit: 100 }),
        userApi.getAll({ limit: 100 }),
        bookingApi.getAll({ limit: 100 }),
        paymentApi.getHistory(),
      ]);

      if (statsRes.data.success) setStats(statsRes.data.stats);
      if (hostelsRes.data.success) setHostels(hostelsRes.data.hostels);
      if (usersRes.data.success) setUsersList(usersRes.data.users);
      if (bookingsRes.data.success) setBookings(bookingsRes.data.bookings);
      if (paymentsRes.data.success) setPayments(paymentsRes.data.payments);
    } catch (err) {
      console.error(err);
      if (!silent) message.error('Failed to load Super Admin dashboard');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  useEffect(() => {
    const lastPage = Math.max(1, Math.ceil(hostels.length / TABLE_PAGE_SIZE));
    setHostelsPage((currentPage) => Math.min(currentPage, lastPage));
  }, [hostels.length]);

  useEffect(() => {
    const lastPage = Math.max(1, Math.ceil(usersList.length / TABLE_PAGE_SIZE));
    setUsersPage((currentPage) => Math.min(currentPage, lastPage));
  }, [usersList.length]);

  useEffect(() => {
    const lastPage = Math.max(1, Math.ceil(bookings.length / TABLE_PAGE_SIZE));
    setBookingsPage((currentPage) => Math.min(currentPage, lastPage));
  }, [bookings.length]);

  useLiveRefresh(() => fetchAdminData(true), 30000);

  // Approve / Reject Hostel
  const handleHostelStatus = async (hostelId: string, status: string, reason?: string) => {
    try {
      const res = await hostelApi.updateStatus(hostelId, { status, rejectionReason: reason });
      if (res.data.success) {
        message.success(`Hostel ${status === 'approved' ? 'approved & published' : 'rejected'}`);
        fetchAdminData();
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Action failed');
    }
  };

  // Create Hostel Admin
  const handleCreateHostelAdmin = async (values: any) => {
    try {
      setCreatingAdmin(true);
      const res = await userApi.createHostelAdmin(values);
      if (res.data.success) {
        message.success('Hostel Admin account created successfully');
        setAdminModalOpen(false);
        adminForm.resetFields();
        fetchAdminData();
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed to create hostel admin');
    } finally {
      setCreatingAdmin(false);
    }
  };

  // Toggle user active status
  const handleToggleUser = async (userId: string) => {
    try {
      const res = await userApi.toggleStatus(userId);
      if (res.data.success) {
        message.success(res.data.message);
        fetchAdminData();
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed to toggle status');
    }
  };

  // Delete user
  const handleDeleteUser = async (userId: string) => {
    try {
      const res = await userApi.delete(userId);
      if (res.data.success) {
        message.success('User deleted successfully');
        fetchAdminData();
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Could not delete user');
    }
  };

  // Delete hostel
  const handleDeleteHostel = async (hostelId: string) => {
    try {
      const res = await hostelApi.delete(hostelId);
      if (res.data.success) {
        message.success('Hostel deleted successfully');
        fetchAdminData();
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Could not delete hostel');
    }
  };

  const pendingHostels = hostels.filter((h) => h.status === 'pending');

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Super Admin Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" /> Super Administrator Portal
            </span>
            <span className="text-xs text-slate-400">HostelHub Global Governance</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">Platform Executive Overview</h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Review registration requests, oversee all hostels, manage user accounts, and track transactions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            type="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setAdminModalOpen(true)}
            className="rounded-xl font-bold bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-500/20"
          >
            Create Hostel Admin
          </Button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-slate-400 block font-medium">Total Hostels</span>
              <span className="text-xl font-black text-slate-800">{stats?.hostels?.total || hostels.length}</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-slate-400 block font-medium">Pending Approvals</span>
              <span className="text-xl font-black text-amber-600">{pendingHostels.length}</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-slate-400 block font-medium">Students Registered</span>
              <span className="text-xl font-black text-slate-800">{stats?.users?.students || 0}</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-slate-400 block font-medium">Total Bookings</span>
              <span className="text-xl font-black text-slate-800">{stats?.bookings?.total || bookings.length}</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm col-span-2 md:col-span-1">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center font-bold">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-slate-400 block font-medium">Platform Volume</span>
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
          defaultActiveKey="approvals"
          items={[
            {
              key: 'approvals',
              label: (
                <span className="font-bold text-sm px-2 flex items-center gap-2">
                  <span>Hostel Approvals</span>
                  {pendingHostels.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-xs">
                      {pendingHostels.length}
                    </span>
                  )}
                </span>
              ),
              children: (
                <div className="space-y-4 pt-2">
                  {pendingHostels.length === 0 ? (
                    <div className="text-center py-12">
                      <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
                      <p className="font-bold text-slate-800">All Registration Requests Reviewed</p>
                      <p className="text-xs text-slate-500">There are no pending hostel approvals at this moment.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {pendingHostels.map((h) => (
                        <div
                          key={h._id}
                          className="p-5 rounded-2xl border border-amber-200 bg-amber-50/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-5"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Tag color="orange" className="font-bold">PENDING APPROVAL</Tag>
                              <span className="text-xs font-semibold text-slate-500">
                                {h.genderType.toUpperCase()} Living
                              </span>
                            </div>
                            <h4 className="text-lg font-bold text-slate-900">{h.name}</h4>
                            <p className="text-xs text-slate-600">
                              {h.address}, {h.city}, {h.state} - {h.pincode}
                            </p>
                            <p className="text-xs text-slate-500 line-clamp-1 max-w-xl">
                              {h.description}
                            </p>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <Button
                              type="primary"
                              onClick={() => handleHostelStatus(h._id, 'approved')}
                              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 font-bold"
                            >
                              Approve & Publish
                            </Button>
                            <Button
                              danger
                              onClick={() => {
                                setSelectedHostelId(h._id);
                                setRejectModalOpen(true);
                              }}
                              className="rounded-xl font-bold"
                            >
                              Reject
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ),
            },
            {
              key: 'hostels',
              label: <span className="font-bold text-sm px-2">All Hostels ({hostels.length})</span>,
              children: (
                <div className="space-y-4 pt-2">
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full min-w-[1100px] table-fixed text-left text-sm">
                      <thead className="bg-slate-50">
                        <tr className="border-b border-slate-200 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                        <th className="w-[18%] py-3 px-3">Hostel Name</th>
                        <th className="w-[17%] py-3 px-3">Location</th>
                        <th className="w-[14%] py-3 px-3">Gender Type</th>
                        <th className="w-[13%] py-3 px-3">Status</th>
                        <th className="w-[12%] py-3 px-3">Starting Price</th>
                        <th className="w-[10%] py-3 px-3">Rating</th>
                        <th className="w-[16%] py-3 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {hostels
                        .slice((hostelsPage - 1) * TABLE_PAGE_SIZE, hostelsPage * TABLE_PAGE_SIZE)
                        .map((h) => (
                        <tr key={h._id} className="align-middle transition-colors hover:bg-indigo-50/40">
                          <td className="py-4 px-3 font-bold text-slate-900">{h.name}</td>
                          <td className="py-4 px-3 text-slate-600">{h.city}, {h.state}</td>
                          <td className="py-4 px-3 capitalize">{h.genderType}</td>
                          <td className="py-4 px-3">
                            <Tag color={h.status === 'approved' ? 'green' : h.status === 'pending' ? 'orange' : 'red'}>
                              {h.status.toUpperCase()}
                            </Tag>
                          </td>
                          <td className="py-4 px-3 font-bold text-slate-900">₹{h.startingPrice}/mo</td>
                          <td className="py-4 px-3">⭐ {h.rating > 0 ? h.rating.toFixed(1) : 'New'}</td>
                          <td className="py-4 px-3 text-right space-x-2">
                            <Popconfirm
                              title="Delete this hostel?"
                              description="This will remove the hostel and all its rooms permanently."
                              onConfirm={() => handleDeleteHostel(h._id)}
                              okText="Delete"
                              cancelText="Cancel"
                              okButtonProps={{ danger: true }}
                            >
                              <Button size="small" danger icon={<Trash2 className="w-3.5 h-3.5" />} className="rounded-lg" />
                            </Popconfirm>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    </table>
                  </div>
                  <TablePagination
                    currentPage={hostelsPage}
                    total={hostels.length}
                    itemLabel="hostels"
                    onChange={setHostelsPage}
                  />
                </div>
              ),
            },
            {
              key: 'users',
              label: <span className="font-bold text-sm px-2">Users & Admins ({usersList.length})</span>,
              children: (
                <div className="space-y-4 pt-2">
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full min-w-[1100px] table-fixed text-left text-sm">
                      <thead className="bg-slate-50">
                        <tr className="border-b border-slate-200 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                        <th className="w-[17%] py-3 px-3">Name</th>
                        <th className="w-[25%] py-3 px-3">Email</th>
                        <th className="w-[15%] py-3 px-3">Role</th>
                        <th className="w-[14%] py-3 px-3">Phone</th>
                        <th className="w-[14%] py-3 px-3">Status</th>
                        <th className="w-[15%] py-3 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {usersList
                        .slice((usersPage - 1) * TABLE_PAGE_SIZE, usersPage * TABLE_PAGE_SIZE)
                        .map((u) => (
                        <tr key={u._id} className="align-middle transition-colors hover:bg-indigo-50/40">
                          <td className="py-4 px-3 font-bold text-slate-900">{u.name}</td>
                          <td className="py-4 px-3 text-slate-600">{u.email}</td>
                          <td className="py-4 px-3">
                            <Tag color={u.role === 'superadmin' ? 'gold' : u.role === 'hosteladmin' ? 'cyan' : 'blue'}>
                              {u.role.toUpperCase()}
                            </Tag>
                          </td>
                          <td className="py-4 px-3 text-slate-600">{u.phone || 'N/A'}</td>
                          <td className="py-4 px-3">
                            <Tag color={u.isActive ? 'green' : 'red'}>
                              {u.isActive ? 'ACTIVE' : 'DEACTIVATED'}
                            </Tag>
                          </td>
                          <td className="py-4 px-3 text-right space-x-2">
                            {u.role !== 'superadmin' && (
                              <>
                                <Button
                                  size="small"
                                  onClick={() => handleToggleUser(u._id)}
                                  className="rounded-lg text-xs"
                                >
                                  {u.isActive ? 'Deactivate' : 'Activate'}
                                </Button>
                                <Popconfirm
                                  title="Delete user?"
                                  onConfirm={() => handleDeleteUser(u._id)}
                                  okButtonProps={{ danger: true }}
                                >
                                  <Button size="small" danger icon={<Trash2 className="w-3.5 h-3.5" />} className="rounded-lg" />
                                </Popconfirm>
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    </table>
                  </div>
                  <TablePagination
                    currentPage={usersPage}
                    total={usersList.length}
                    itemLabel="users"
                    onChange={setUsersPage}
                  />
                </div>
              ),
            },
            {
              key: 'bookings',
              label: <span className="font-bold text-sm px-2">All Platform Bookings ({bookings.length})</span>,
              children: (
                <div className="space-y-4 pt-2">
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full min-w-[1100px] table-fixed text-left text-sm">
                      <thead className="bg-slate-50">
                        <tr className="border-b border-slate-200 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                        <th className="w-[14%] py-3 px-3">Booking ID</th>
                        <th className="w-[17%] py-3 px-3">Hostel</th>
                        <th className="w-[17%] py-3 px-3">Student Name</th>
                        <th className="w-[16%] py-3 px-3">Stay Dates</th>
                        <th className="w-[11%] py-3 px-3">Amount</th>
                        <th className="w-[14%] py-3 px-3">Booking Status</th>
                        <th className="w-[11%] py-3 px-3">Payment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {bookings
                        .slice((bookingsPage - 1) * TABLE_PAGE_SIZE, bookingsPage * TABLE_PAGE_SIZE)
                        .map((b) => (
                        <tr key={b._id} className="align-middle transition-colors hover:bg-indigo-50/40">
                          <td className="py-4 px-3 font-mono font-bold text-indigo-600">#{b.bookingId}</td>
                          <td className="py-4 px-3 font-medium text-slate-800">{b.hostelId?.name}</td>
                          <td className="py-4 px-3">{b.studentDetails?.name}</td>
                          <td className="py-4 px-3 text-slate-600">
                            {dayjs(b.checkInDate).format('DD MMM')} – {dayjs(b.checkOutDate).format('DD MMM YYYY')}
                          </td>
                          <td className="py-4 px-3 font-bold text-slate-900">₹{b.totalAmount.toLocaleString()}</td>
                          <td className="py-4 px-3">
                            <Tag
                              color={
                                b.status === 'Confirmed'
                                  ? 'green'
                                  : b.status === 'CheckedIn'
                                  ? 'blue'
                                  : b.status === 'Approved'
                                  ? 'processing'
                                  : b.status === 'Pending'
                                  ? 'orange'
                                  : 'default'
                              }
                            >
                              {b.status.toUpperCase()}
                            </Tag>
                          </td>
                          <td className="py-4 px-3">
                            <Tag color={b.paymentStatus === 'Paid' ? 'green' : 'orange'}>
                              {b.paymentStatus.toUpperCase()}
                            </Tag>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    </table>
                  </div>
                  <TablePagination
                    currentPage={bookingsPage}
                    total={bookings.length}
                    itemLabel="bookings"
                    onChange={setBookingsPage}
                  />
                </div>
              ),
            },
          ]}
        />
      </div>

      {/* Create Hostel Admin Modal */}
      <Modal
        open={adminModalOpen}
        onCancel={() => setAdminModalOpen(false)}
        footer={null}
        title="Add New Hostel Admin Account"
        width={480}
        centered
      >
        <Form form={adminForm} layout="vertical" onFinish={handleCreateHostelAdmin} className="pt-2">
          <Form.Item name="name" label="Admin Full Name" rules={[{ required: true }]}>
            <Input placeholder="e.g. Vikram Malhotra" />
          </Form.Item>
          <Form.Item name="email" label="Email Address" rules={[{ required: true, type: 'email' }]}>
            <Input placeholder="admin@hostelhub.com" />
          </Form.Item>
          <Form.Item name="password" label="Temporary Password" rules={[{ required: true, min: 6 }]}>
            <Input.Password placeholder="Min 6 characters" />
          </Form.Item>
          <Form.Item name="phone" label="Phone Number">
            <Input placeholder="+91 98765 00000" />
          </Form.Item>

          <div className="flex justify-end gap-2 pt-2">
            <Button onClick={() => setAdminModalOpen(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={creatingAdmin} className="bg-indigo-600">
              Create Admin
            </Button>
          </div>
        </Form>
      </Modal>

      {/* Reject Hostel Modal */}
      <Modal
        open={rejectModalOpen}
        onCancel={() => setRejectModalOpen(false)}
        title="Decline Hostel Registration"
        onOk={() => {
          if (selectedHostelId) {
            handleHostelStatus(selectedHostelId, 'rejected', rejectReason);
            setRejectModalOpen(false);
            setRejectReason('');
          }
        }}
        okText="Decline Registration"
        okButtonProps={{ danger: true }}
      >
        <p className="text-xs text-slate-500 mb-2">
          State the reason for rejecting this hostel registration request:
        </p>
        <Input.TextArea
          rows={3}
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="e.g. Insufficient safety compliance documents or invalid address..."
        />
      </Modal>

    </div>
  );
};
