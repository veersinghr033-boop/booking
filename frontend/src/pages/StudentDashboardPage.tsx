import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { bookingApi, paymentApi, dashboardApi } from '../services/api';
import { Booking, Payment } from '../types';
import { PaymentModal } from '../components/PaymentModal';
import { ReceiptModal } from '../components/ReceiptModal';
import { ReviewModal } from '../components/ReviewModal';
import { StatCard } from '../components/StatCard';
import {
  Calendar,
  CreditCard,
  Building,
  CheckCircle2,
  Clock,
  XCircle,
  FileText,
  Star,
  MapPin,
  ExternalLink,
  Ban,
  ArrowRight,
} from 'lucide-react';
import { Tabs, Tag, Button, Spin, Empty, message, Popconfirm } from 'antd';
import dayjs from 'dayjs';
import { useLiveRefresh } from '../hooks/useLiveRefresh';
import { TABLE_PAGE_SIZE, TablePagination } from '../components/TablePagination';

export const StudentDashboardPage: React.FC = () => {
  const { user } = useAuth();

  const [stats, setStats] = useState<any>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [paymentPage, setPaymentPage] = useState(1);
  const [loading, setLoading] = useState<boolean>(true);

  // Modals state
  const [selectedBookingForPay, setSelectedBookingForPay] = useState<Booking | null>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState<boolean>(false);
  const [receiptData, setReceiptData] = useState<any | null>(null);
  const [receiptModalOpen, setReceiptModalOpen] = useState<boolean>(false);
  const [reviewHostel, setReviewHostel] = useState<{ id: string; name: string } | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState<boolean>(false);

  const fetchDashboardData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const [statsRes, bookingsRes, paymentsRes] = await Promise.all([
        dashboardApi.getStudentStats(),
        bookingApi.getMyBookings(),
        paymentApi.getHistory(),
      ]);

      if (statsRes.data.success) setStats(statsRes.data.stats);
      if (bookingsRes.data.success) setBookings(bookingsRes.data.bookings);
      if (paymentsRes.data.success) setPayments(paymentsRes.data.payments);
    } catch (err) {
      console.error(err);
      if (!silent) message.error('Failed to load student dashboard data');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    const lastPage = Math.max(1, Math.ceil(payments.length / TABLE_PAGE_SIZE));
    setPaymentPage((currentPage) => Math.min(currentPage, lastPage));
  }, [payments.length]);

  useLiveRefresh(() => fetchDashboardData(true), 30000);

  const handleCancelBooking = async (bookingId: string) => {
    try {
      const res = await bookingApi.cancel(bookingId, { cancellationReason: 'Student requested cancellation' });
      if (res.data.success) {
        message.success('Booking cancelled successfully');
        fetchDashboardData();
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Could not cancel booking');
    }
  };

  const handleOpenReceipt = async (paymentIdOrBookingId: string) => {
    try {
      const res = await paymentApi.getReceipt(paymentIdOrBookingId);
      if (res.data.success) {
        setReceiptData(res.data.receipt);
        setReceiptModalOpen(true);
      }
    } catch (err) {
      message.error('Could not fetch receipt details');
    }
  };

  const getStatusTag = (status: string) => {
    switch (status) {
      case 'Confirmed':
        return <Tag color="success" className="font-bold">CONFIRMED</Tag>;
      case 'Pending':
        return <Tag color="warning" className="font-bold">PENDING APPROVAL</Tag>;
      case 'Approved':
        return <Tag color="processing" className="font-bold">APPROVED — PAYMENT REQUIRED</Tag>;
      case 'CheckedIn':
        return <Tag color="blue" className="font-bold">CHECKED IN</Tag>;
      case 'Completed':
        return <Tag color="processing" className="font-bold">COMPLETED STAY</Tag>;
      case 'Cancelled':
        return <Tag color="error" className="font-bold">CANCELLED</Tag>;
      case 'Rejected':
        return <Tag color="default" className="font-bold">DECLINED</Tag>;
      default:
        return <Tag>{status}</Tag>;
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-700 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-indigo-200/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <span className="px-3 py-1 rounded-full bg-white/20 text-white text-xs font-bold uppercase tracking-wider">
            Student Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-black mt-2">
            Welcome back, {user?.name}!
          </h1>
          <p className="text-indigo-100 text-xs sm:text-sm mt-1">
            {user?.college ? `${user.college} · ` : ''}Manage your hostel stays, rent payments, and receipts
          </p>
        </div>
        <div className="flex gap-3">
          <Button
            type="default"
            size="large"
            onClick={() => window.location.href = '/hostels'}
            className="rounded-xl font-bold bg-white text-indigo-700 hover:bg-indigo-50 border-none shadow-md"
          >
            Explore More Hostels
          </Button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          icon={<Building className="w-5 h-5" />}
          label="Total Bookings"
          value={stats?.totalBookings || bookings.length}
          iconClassName="bg-indigo-50 text-indigo-600"
        />
        <StatCard
          icon={<CheckCircle2 className="w-5 h-5" />}
          label="Active / Confirmed"
          value={stats?.activeBookings || 0}
          iconClassName="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          icon={<Clock className="w-5 h-5" />}
          label="Completed Stays"
          value={stats?.completedBookings || 0}
          iconClassName="bg-amber-50 text-amber-600"
        />
        <StatCard
          icon={<CreditCard className="w-5 h-5" />}
          label="Total Paid"
          value={`₹${(stats?.totalSpent || 0).toLocaleString()}`}
          iconClassName="bg-violet-50 text-violet-600"
          valueClassName="text-indigo-700"
        />
      </div>

      {/* Tabs Layout */}
      <div className="bg-white p-4 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
        <Tabs
          defaultActiveKey="bookings"
          items={[
            {
              key: 'bookings',
              label: <span className="font-bold text-sm px-2">My Bookings ({bookings.length})</span>,
              children: (
                <div className="space-y-4 pt-2">
                  {bookings.length === 0 ? (
                    <div className="text-center py-12">
                      <Empty description="You have not made any bookings yet" />
                      <Button
                        type="primary"
                        onClick={() => window.location.href = '/hostels'}
                        className="rounded-xl bg-indigo-600 mt-4"
                      >
                        Browse Hostels Now
                      </Button>
                    </div>
                  ) : (
                    bookings.map((b) => (
                      <div
                        key={b._id}
                        className="w-full min-w-0 p-4 sm:p-5 rounded-2xl border border-slate-200 hover:border-indigo-200 transition-all bg-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 md:gap-6"
                      >
                        {/* Hostel & Room info */}
                        <div className="w-full min-w-0 md:flex-1 space-y-2">
                          <div className="flex min-w-0 flex-wrap items-center gap-2">
                            <span className="max-w-full break-all rounded bg-indigo-50 px-2 py-1 font-mono text-xs font-bold leading-4 text-indigo-600">
                              #{b.bookingId}
                            </span>
                            {getStatusTag(b.status)}
                            {b.paymentStatus === 'Paid' ? (
                              <Tag color="green">PAID</Tag>
                            ) : (
                              <Tag color="orange">PAYMENT PENDING</Tag>
                            )}
                          </div>

                          <h4 className="break-words text-lg font-bold text-slate-900">{b.hostelId?.name}</h4>
                          <div className="flex min-w-0 flex-col gap-2 text-xs text-slate-500 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
                            <span className="flex min-w-0 items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                              <span className="break-words">{b.hostelId?.city}</span>
                            </span>
                            <span className="min-w-0 break-words">
                              Room: {b.roomId?.roomNumber || 'Assigned'} ({b.roomId?.roomType})
                              {b.bedNumbers?.length
                                ? ` · Beds ${b.bedNumbers.join(', ')}`
                                : b.bedNumber
                                ? ` · Bed ${b.bedNumber}`
                                : ''}
                            </span>
                            <span className="flex min-w-0 items-start gap-1">
                              <Calendar className="mt-0.5 w-3.5 h-3.5 shrink-0 text-slate-400" />
                              <span className="break-words">
                                {dayjs(b.checkInDate).format('DD MMM YYYY')} – {dayjs(b.checkOutDate).format('DD MMM YYYY')} ({b.totalDays} Days)
                              </span>
                            </span>
                          </div>
                          {b.status === 'Rejected' && b.rejectionReason && (
                            <p className="text-xs text-rose-600">Reason: {b.rejectionReason}</p>
                          )}
                        </div>

                        {/* Price & Actions */}
                        <div className="flex w-full min-w-0 flex-col gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between md:w-auto md:shrink-0 md:border-t-0 md:pt-0 md:justify-end md:gap-5">
                          <div className="flex items-center justify-between gap-2 sm:block sm:text-right shrink-0 whitespace-nowrap">
                            <span className="text-[11px] text-slate-400 block font-medium">Total Rent</span>
                            <span className="text-xl font-black text-slate-900 sm:block">
                              ₹{b.totalAmount.toLocaleString()}
                            </span>
                          </div>

                          <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto sm:flex-nowrap sm:justify-end shrink-0">
                            {/* Payment is available only after admin approval */}
                            {b.paymentStatus !== 'Paid' &&
                              (b.status === 'Approved' || b.status === 'Confirmed') && (
                              <Button
                                type="primary"
                                onClick={() => {
                                  setSelectedBookingForPay(b);
                                  setPaymentModalOpen(true);
                                }}
                                className="min-w-0 flex-1 justify-center rounded-xl bg-indigo-600 font-bold sm:flex-none"
                              >
                                Pay Now
                              </Button>
                            )}

                            {/* View Receipt if paid */}
                            {b.paymentStatus === 'Paid' && (
                              <Button
                                type="default"
                                icon={<FileText className="w-4 h-4" />}
                                onClick={() => handleOpenReceipt(b._id)}
                                className="min-w-0 flex-1 justify-center rounded-xl text-xs font-semibold sm:flex-none"
                              >
                                Receipt
                              </Button>
                            )}

                            {/* Write Review if confirmed or completed */}
                            {b.status === 'Completed' && (
                              <Button
                                type="default"
                                icon={<Star className="w-4 h-4 text-amber-500" />}
                                onClick={() => {
                                  setReviewHostel({ id: b.hostelId._id, name: b.hostelId.name });
                                  setReviewModalOpen(true);
                                }}
                                className="min-w-0 flex-1 justify-center rounded-xl text-xs font-semibold sm:flex-none"
                              >
                                Review
                              </Button>
                            )}

                            {/* Cancel Booking option */}
                            {b.status !== 'Cancelled' &&
                              b.status !== 'Completed' &&
                              b.status !== 'CheckedIn' && (
                              <Popconfirm
                                title="Cancel this booking?"
                                description="Are you sure you want to cancel this reservation request?"
                                onConfirm={() => handleCancelBooking(b._id)}
                                okText="Yes, Cancel"
                                cancelText="Keep"
                                okButtonProps={{ danger: true }}
                              >
                                <Button
                                  danger
                                  type="text"
                                  className="min-w-0 flex-1 text-center text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl sm:flex-none"
                                >
                                  Cancel
                                </Button>
                              </Popconfirm>
                            )}
                          </div>
                        </div>

                      </div>
                    ))
                  )}
                </div>
              ),
            },
            {
              key: 'payments',
              label: <span className="font-bold text-sm px-2">Payment History ({payments.length})</span>,
              children: (
                <div className="space-y-3 pt-2">
                  {payments.length === 0 ? (
                    <Empty description="No transaction history found" className="py-12" />
                  ) : (
                    <>
                      <div className="overflow-x-auto rounded-xl border border-slate-200">
                        <table className="responsive-data-table w-full min-w-[1100px] table-fixed text-left text-sm">
                        <thead className="bg-slate-50">
                          <tr className="border-b border-slate-200 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                            <th className="w-[18%] py-3 px-3">Receipt / Txn ID</th>
                            <th className="w-[16%] py-3 px-3">Hostel</th>
                            <th className="w-[14%] py-3 px-3">Payment Method</th>
                            <th className="w-[18%] py-3 px-3">Date</th>
                            <th className="w-[11%] py-3 px-3">Amount</th>
                            <th className="w-[11%] py-3 px-3">Status</th>
                            <th className="w-[12%] py-3 px-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {payments
                            .slice((paymentPage - 1) * TABLE_PAGE_SIZE, paymentPage * TABLE_PAGE_SIZE)
                            .map((p) => (
                            <tr key={p._id} className="align-middle transition-colors hover:bg-indigo-50/40">
                              <td data-label="Receipt / Txn ID" className="py-4 px-3 font-mono font-bold text-slate-800">
                                {p.receiptNumber}
                                <span className="block text-[10px] text-slate-400 font-normal">
                                  {p.transactionId}
                                </span>
                              </td>
                              <td data-label="Hostel" className="py-4 px-3 font-medium text-slate-800">
                                {typeof p.hostelId === 'object' ? (p.hostelId as any)?.name : 'Hostel'}
                              </td>
                              <td data-label="Payment Method" className="py-4 px-3 text-slate-600">{p.paymentMethod}</td>
                              <td data-label="Date" className="py-4 px-3 text-slate-600">
                                {p.paidAt ? dayjs(p.paidAt).format('DD MMM YYYY, hh:mm A') : 'Pending'}
                              </td>
                              <td data-label="Amount" className="py-4 px-3 font-bold text-slate-900">
                                ₹{p.amount.toLocaleString()}
                              </td>
                              <td data-label="Status" className="py-4 px-3">
                                <Tag color={p.status === 'Paid' ? 'green' : 'orange'}>
                                  {p.status.toUpperCase()}
                                </Tag>
                              </td>
                              <td data-label="Action" className="py-4 px-3 text-right">
                                <Button
                                  size="small"
                                  onClick={() => handleOpenReceipt(p._id)}
                                  className="rounded-lg text-xs font-semibold"
                                >
                                  View Receipt
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      </div>
                      <TablePagination
                        currentPage={paymentPage}
                        total={payments.length}
                        itemLabel="payments"
                        onChange={setPaymentPage}
                      />
                    </>
                  )}
                </div>
              ),
            },
          ]}
        />
      </div>

      {/* Payment Checkout Modal */}
      <PaymentModal
        open={paymentModalOpen}
        booking={selectedBookingForPay}
        onClose={() => setPaymentModalOpen(false)}
        onPaymentSuccess={() => {
          fetchDashboardData();
          message.success('Payment completed successfully!');
        }}
      />

      {/* Digital Receipt Modal */}
      <ReceiptModal
        open={receiptModalOpen}
        receiptData={receiptData}
        onClose={() => setReceiptModalOpen(false)}
      />

      {/* Review Modal */}
      {reviewHostel && (
        <ReviewModal
          open={reviewModalOpen}
          hostelId={reviewHostel.id}
          hostelName={reviewHostel.name}
          onClose={() => setReviewModalOpen(false)}
          onSuccess={fetchDashboardData}
        />
      )}

    </div>
  );
};
