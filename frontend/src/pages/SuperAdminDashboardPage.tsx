import React, { useState, useEffect, useMemo } from 'react';
import {
  dashboardApi,
  hostelApi,
  userApi,
  bookingApi,
  paymentApi,
} from '../services/api';
import { Hostel, User, Booking, Payment } from '../types';
import { BookingBreakdown } from '../components/AdminAnalyticsSection';
import { ReceiptModal } from '../components/ReceiptModal';
import { ApprovalsTab } from '../components/super-admin/ApprovalsTab';
import { BookingsTab } from '../components/super-admin/BookingsTab';
import { CreateHostelAdminModal } from '../components/super-admin/CreateHostelAdminModal';
import { EditUserModal } from '../components/super-admin/EditUserModal';
import { HostelsTab } from '../components/super-admin/HostelsTab';
import { OverviewTab } from '../components/super-admin/OverviewTab';
import { PaymentsTab } from '../components/super-admin/PaymentsTab';
import { RejectHostelModal } from '../components/super-admin/RejectHostelModal';
import { SuperAdminHeader } from '../components/super-admin/SuperAdminHeader';
import { SuperAdminStats, SuperAdminStatsData } from '../components/super-admin/SuperAdminStats';
import { UsersTab } from '../components/super-admin/UsersTab';
import { Building2, Calendar, Clock, CreditCard, LayoutDashboard, Users } from 'lucide-react';
import { Form, message, Spin, Tabs } from 'antd';
import { useLiveRefresh } from '../hooks/useLiveRefresh';

export const SuperAdminDashboardPage: React.FC = () => {
  const [stats, setStats] = useState<SuperAdminStatsData | null>(null);
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [activeTab, setActiveTab] = useState<string>('overview');

  // Pagination states
  const [hostelsPage, setHostelsPage] = useState(1);
  const [usersPage, setUsersPage] = useState(1);
  const [bookingsPage, setBookingsPage] = useState(1);
  const [paymentsPage, setPaymentsPage] = useState(1);

  // Filters & search states
  const [hostelSearch, setHostelSearch] = useState('');
  const [hostelStatusFilter, setHostelStatusFilter] = useState<string>('all');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('all');
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<string>('all');
  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>('all');

  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Create Hostel Admin Modal
  const [adminModalOpen, setAdminModalOpen] = useState<boolean>(false);
  const [adminForm] = Form.useForm();
  const [creatingAdmin, setCreatingAdmin] = useState<boolean>(false);

  // Edit User Modal
  const [editUserModalOpen, setEditUserModalOpen] = useState<boolean>(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editUserForm] = Form.useForm();
  const [savingUser, setSavingUser] = useState<boolean>(false);

  // Reject Hostel Modal
  const [rejectModalOpen, setRejectModalOpen] = useState<boolean>(false);
  const [selectedHostelId, setSelectedHostelId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('');

  // Receipt Modal
  const [receiptData, setReceiptData] = useState<any | null>(null);
  const [receiptModalOpen, setReceiptModalOpen] = useState<boolean>(false);

  const fetchAdminData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      else setRefreshing(true);

      const [statsRes, hostelsRes, usersRes, bookingsRes, paymentsRes] = await Promise.all([
        dashboardApi.getSuperAdminStats(),
        hostelApi.getAllForAdmin({ limit: 200 }),
        userApi.getAll({ limit: 200 }),
        bookingApi.getAll({ limit: 200 }),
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
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  useLiveRefresh(() => fetchAdminData(true), 30000);

  // Filtered lists
  const pendingHostels = useMemo(
    () => hostels.filter((h) => h.status === 'pending'),
    [hostels]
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

  const filteredHostels = useMemo(() => {
    const q = hostelSearch.trim().toLowerCase();
    return hostels.filter((h) => {
      if (hostelStatusFilter !== 'all' && h.status !== hostelStatusFilter) return false;
      if (!q) return true;
      return (
        h.name?.toLowerCase().includes(q) ||
        h.city?.toLowerCase().includes(q) ||
        h.state?.toLowerCase().includes(q)
      );
    });
  }, [hostels, hostelSearch, hostelStatusFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return usersList.filter((u) => {
      if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
      if (!q) return true;
      return (
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        (u.phone && u.phone.toLowerCase().includes(q))
      );
    });
  }, [usersList, userSearch, userRoleFilter]);

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (bookingStatusFilter !== 'all' && b.status !== bookingStatusFilter) return false;
      if (!q) return true;
      return (
        b.bookingId?.toLowerCase().includes(q) ||
        b.studentDetails?.name?.toLowerCase().includes(q) ||
        b.studentDetails?.email?.toLowerCase().includes(q) ||
        b.hostelId?.name?.toLowerCase().includes(q)
      );
    });
  }, [bookings, bookingSearch, bookingStatusFilter]);

  const filteredPayments = useMemo(() => {
    const q = paymentSearch.trim().toLowerCase();
    return payments.filter((p) => {
      if (paymentStatusFilter !== 'all' && p.status !== paymentStatusFilter) return false;
      if (!q) return true;
      const hostelName = typeof p.hostelId === 'object' ? (p.hostelId as any)?.name || '' : '';
      const studentName = typeof p.studentId === 'object' ? (p.studentId as any)?.name || '' : '';
      return (
        p.receiptNumber?.toLowerCase().includes(q) ||
        p.transactionId?.toLowerCase().includes(q) ||
        hostelName.toLowerCase().includes(q) ||
        studentName.toLowerCase().includes(q)
      );
    });
  }, [payments, paymentSearch, paymentStatusFilter]);

  useEffect(() => {
    setHostelsPage(1);
  }, [hostelSearch, hostelStatusFilter]);

  useEffect(() => {
    setUsersPage(1);
  }, [userSearch, userRoleFilter]);

  useEffect(() => {
    setBookingsPage(1);
  }, [bookingSearch, bookingStatusFilter]);

  useEffect(() => {
    setPaymentsPage(1);
  }, [paymentSearch, paymentStatusFilter]);

  // Actions
  const handleHostelStatus = async (hostelId: string, status: string, reason?: string) => {
    try {
      const res = await hostelApi.updateStatus(hostelId, { status, rejectionReason: reason });
      if (res.data.success) {
        message.success(`Hostel ${status === 'approved' ? 'approved & published' : 'rejected'}`);
        fetchAdminData(true);
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Action failed');
    }
  };

  const openRejectHostelModal = (hostelId: string) => {
    setSelectedHostelId(hostelId);
    setRejectReason('');
    setRejectModalOpen(true);
  };

  const handleRejectHostel = () => {
    if (!selectedHostelId) return;
    handleHostelStatus(selectedHostelId, 'rejected', rejectReason);
    setRejectModalOpen(false);
    setRejectReason('');
  };

  const handleCreateHostelAdmin = async (values: any) => {
    try {
      setCreatingAdmin(true);
      const res = await userApi.createHostelAdmin(values);
      if (res.data.success) {
        message.success('Hostel Admin account created successfully');
        setAdminModalOpen(false);
        adminForm.resetFields();
        fetchAdminData(true);
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed to create hostel admin');
    } finally {
      setCreatingAdmin(false);
    }
  };

  const handleOpenEditUser = (targetUser: User) => {
    setEditingUser(targetUser);
    editUserForm.setFieldsValue({
      name: targetUser.name,
      email: targetUser.email,
      phone: targetUser.phone || '',
      role: targetUser.role,
    });
    setEditUserModalOpen(true);
  };

  const handleSaveUser = async (values: any) => {
    if (!editingUser) return;
    try {
      setSavingUser(true);
      const res = await userApi.update(editingUser._id, values);
      if (res.data.success) {
        message.success('User details updated');
        setEditUserModalOpen(false);
        setEditingUser(null);
        fetchAdminData(true);
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed to update user');
    } finally {
      setSavingUser(false);
    }
  };

  const handleToggleUser = async (userId: string) => {
    try {
      const res = await userApi.toggleStatus(userId);
      if (res.data.success) {
        message.success(res.data.message);
        fetchAdminData(true);
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed to toggle status');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      const res = await userApi.delete(userId);
      if (res.data.success) {
        message.success('User deleted successfully');
        fetchAdminData(true);
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Could not delete user');
    }
  };

  const handleDeleteHostel = async (hostelId: string) => {
    try {
      const res = await hostelApi.delete(hostelId);
      if (res.data.success) {
        message.success('Hostel deleted successfully');
        fetchAdminData(true);
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Could not delete hostel');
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
      message.error('Could not load payment receipt');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  const paidTransactionsCount = payments.filter((p) => p.status === 'Paid').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6 sm:space-y-8">
      
      <SuperAdminHeader
        refreshing={refreshing}
        pendingHostelCount={pendingHostels.length}
        onRefresh={() => fetchAdminData(true)}
        onReviewPending={() => setActiveTab('approvals')}
        onCreateAdmin={() => setAdminModalOpen(true)}
      />
      <SuperAdminStats
        stats={stats}
        hostels={hostels}
        pendingHostelCount={pendingHostels.length}
        users={usersList}
        bookings={bookings}
        paidTransactionsCount={paidTransactionsCount}
      />

      {/* Main Executive Workspace Tabs */}
      <div className="bg-white p-4 sm:p-7 rounded-3xl border border-slate-200 shadow-sm">
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: 'overview',
              label: (
                <span className="font-bold text-xs sm:text-sm px-1 flex items-center gap-1.5">
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Overview</span>
                </span>
              ),
              children: (
                <OverviewTab
                  revenueChart={stats?.revenue?.chart || []}
                  bookingsBreakdown={analyticsBookings}
                  totalRevenue={stats?.revenue?.total || 0}
                  pendingHostels={pendingHostels}
                  payments={payments}
                  onNavigate={setActiveTab}
                  onHostelStatusChange={handleHostelStatus}
                  onRejectHostel={openRejectHostelModal}
                />
              ),
            },
            {
              key: 'approvals',
              label: (
                <span className="font-bold text-xs sm:text-sm px-1 flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  <span>Approvals</span>
                  {pendingHostels.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[11px]">
                      {pendingHostels.length}
                    </span>
                  )}
                </span>
              ),
              children: (
                <ApprovalsTab
                  pendingHostels={pendingHostels}
                  onHostelStatusChange={handleHostelStatus}
                  onRejectHostel={openRejectHostelModal}
                />
              ),
            },
            {
              key: 'hostels',
              label: (
                <span className="font-bold text-xs sm:text-sm px-1 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4" />
                  <span>Hostels ({hostels.length})</span>
                </span>
              ),
              children: (
                <HostelsTab
                  hostels={filteredHostels}
                  search={hostelSearch}
                  onSearchChange={setHostelSearch}
                  statusFilter={hostelStatusFilter}
                  onStatusFilterChange={setHostelStatusFilter}
                  page={hostelsPage}
                  onPageChange={setHostelsPage}
                  onHostelStatusChange={handleHostelStatus}
                  onDeleteHostel={handleDeleteHostel}
                />
              ),
            },
            {
              key: 'users',
              label: (
                <span className="font-bold text-xs sm:text-sm px-1 flex items-center gap-1.5">
                  <Users className="w-4 h-4" />
                  <span>Users ({usersList.length})</span>
                </span>
              ),
              children: (
                <UsersTab
                  users={filteredUsers}
                  search={userSearch}
                  onSearchChange={setUserSearch}
                  roleFilter={userRoleFilter}
                  onRoleFilterChange={setUserRoleFilter}
                  page={usersPage}
                  onPageChange={setUsersPage}
                  onEditUser={handleOpenEditUser}
                  onToggleUser={handleToggleUser}
                  onDeleteUser={handleDeleteUser}
                />
              ),
            },
            {
              key: 'bookings',
              label: (
                <span className="font-bold text-xs sm:text-sm px-1 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" />
                  <span>Bookings ({bookings.length})</span>
                </span>
              ),
              children: (
                <BookingsTab
                  bookings={filteredBookings}
                  search={bookingSearch}
                  onSearchChange={setBookingSearch}
                  statusFilter={bookingStatusFilter}
                  onStatusFilterChange={setBookingStatusFilter}
                  page={bookingsPage}
                  onPageChange={setBookingsPage}
                />
              ),
            },
            {
              key: 'payments',
              label: (
                <span className="font-bold text-xs sm:text-sm px-1 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4" />
                  <span>Payments ({payments.length})</span>
                </span>
              ),
              children: (
                <PaymentsTab
                  payments={filteredPayments}
                  search={paymentSearch}
                  onSearchChange={setPaymentSearch}
                  statusFilter={paymentStatusFilter}
                  onStatusFilterChange={setPaymentStatusFilter}
                  page={paymentsPage}
                  onPageChange={setPaymentsPage}
                  onOpenReceipt={handleOpenReceipt}
                />
              ),
            },
          ]}
        />
      </div>

      <CreateHostelAdminModal
        open={adminModalOpen}
        form={adminForm}
        creating={creatingAdmin}
        onCancel={() => setAdminModalOpen(false)}
        onSubmit={handleCreateHostelAdmin}
      />

      <EditUserModal
        open={editUserModalOpen}
        user={editingUser}
        form={editUserForm}
        saving={savingUser}
        onModalCancel={() => {
          setEditUserModalOpen(false);
          setEditingUser(null);
        }}
        onCancelButton={() => setEditUserModalOpen(false)}
        onSubmit={handleSaveUser}
      />

      <RejectHostelModal
        open={rejectModalOpen}
        reason={rejectReason}
        onReasonChange={setRejectReason}
        onCancel={() => setRejectModalOpen(false)}
        onSubmit={handleRejectHostel}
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
