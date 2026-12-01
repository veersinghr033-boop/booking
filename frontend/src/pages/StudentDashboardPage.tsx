import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { bookingApi, paymentApi, dashboardApi } from '../services/api';
import { Booking, Payment } from '../types';
import { PaymentModal } from '../components/PaymentModal';
import { ReceiptModal } from '../components/ReceiptModal';
import { ReviewModal } from '../components/ReviewModal';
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
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <Building className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-slate-400 block font-medium">Total Bookings</span>
              <span className="text-xl font-black text-slate-800">{stats?.totalBookings || bookings.length}</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-slate-400 block font-medium">Active / Confirmed</span>
              <span className="text-xl font-black text-slate-800">{stats?.activeBookings || 0}</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-slate-400 block font-medium">Completed Stays</span>
              <span className="text-xl font-black text-slate-800">{stats?.completedBookings || 0}</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center font-bold">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-slate-400 block font-medium">Total Paid</span>
              <span className="text-xl font-black text-indigo-700">₹{(stats?.totalSpent || 0).toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Layout */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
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
                        className="p-5 rounded-2xl border border-slate-200 hover:border-indigo-200 transition-all bg-white flex flex-col md:flex-row items-start md:items-center justify-between gap-5"
                      >
                        {/* Hostel & Room info */}
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                              #{b.bookingId}
                            </span>
                            {getStatusTag(b.status)}
                            {b.paymentStatus === 'Paid' ? (
                              <Tag color="green">PAID</Tag>
                            ) : (
                              <Tag color="orange">PAYMENT PENDING</Tag>
                            )}
                          </div>

                          <h4 className="text-lg font-bold text-slate-900">{b.hostelId?.name}</h4>
                          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                              {b.hostelId?.city}
                            </span>
                            <span>·</span>
                            <span>
                              Room: {b.roomId?.roomNumber || 'Assigned'} ({b.roomId?.roomType})
                              {b.bedNumbers?.length
                                ? ` · Beds ${b.bedNumbers.join(', ')}`
                                : b.bedNumber
                                ? ` · Bed ${b.bedNumber}`
                                : ''}
                            </span>
                            <span>·</span>
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-slate-400" />
                              {dayjs(b.checkInDate).format('DD MMM YYYY')} – {dayjs(b.checkOutDate).format('DD MMM YYYY')} ({b.totalDays} Days)
                            </span>
                          </div>
                          {b.status === 'Rejected' && b.rejectionReason && (
                            <p className="text-xs text-rose-600">Reason: {b.rejectionReason}</p>
                          )}
                        </div>

                        {/* Price & Actions */}
                        <div className="flex items-center justify-between md:justify-end gap-4 w-full md:w-auto pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
                          <div className="text-left md:text-right">
                            <span className="text-[11px] text-slate-400 block font-medium">Total Rent</span>
                            <span className="text-xl font-black text-slate-900">
                              ₹{b.totalAmount.toLocaleString()}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            {/* Payment is available only after admin approval */}
                            {b.paymentStatus !== 'Paid' &&
                              (b.status === 'Approved' || b.status === 'Confirmed') && (
                              <Button
                                type="primary"
                                onClick={() => {
                                  setSelectedBookingForPay(b);
                                  setPaymentModalOpen(true);
                                }}
                                className="rounded-xl bg-indigo-600 font-bold"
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
                                className="rounded-xl text-xs font-semibold"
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
                                className="rounded-xl text-xs font-semibold"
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
                                  className="text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl"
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
                        <table className="w-full min-w-[1100px] table-fixed text-left text-sm">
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
                              <td className="py-4 px-3 font-mono font-bold text-slate-800">
                                {p.receiptNumber}
                                <span className="block text-[10px] text-slate-400 font-normal">
                                  {p.transactionId}
                                </span>
                              </td>
                              <td className="py-4 px-3 font-medium text-slate-800">
                                {typeof p.hostelId === 'object' ? (p.hostelId as any)?.name : 'Hostel'}
                              </td>
                              <td className="py-4 px-3 text-slate-600">{p.paymentMethod}</td>
                              <td className="py-4 px-3 text-slate-600">
                                {p.paidAt ? dayjs(p.paidAt).format('DD MMM YYYY, hh:mm A') : 'Pending'}
                              </td>
                              <td className="py-4 px-3 font-bold text-slate-900">
                                ₹{p.amount.toLocaleString()}
                              </td>
                              <td className="py-4 px-3">
                                <Tag color={p.status === 'Paid' ? 'green' : 'orange'}>
                                  {p.status.toUpperCase()}
                                </Tag>
                              </td>
                              <td className="py-4 px-3 text-right">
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
