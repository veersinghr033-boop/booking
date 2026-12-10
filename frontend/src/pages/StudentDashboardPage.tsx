import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { bookingApi, paymentApi, dashboardApi } from '../services/api';
import { Booking, Payment } from '../types';
import { PaymentModal } from '../components/PaymentModal';
import { ReceiptModal } from '../components/ReceiptModal';
import { ReviewModal } from '../components/ReviewModal';
import { StudentBookingsTab } from '../components/student-dashboard/StudentBookingsTab';
import { StudentDashboardHeader } from '../components/student-dashboard/StudentDashboardHeader';
import {
  StudentDashboardStats,
  StudentDashboardStatsData,
} from '../components/student-dashboard/StudentDashboardStats';
import { StudentPaymentHistoryTab } from '../components/student-dashboard/StudentPaymentHistoryTab';
import { StudentSavedHostelsTab } from '../components/student-dashboard/StudentSavedHostelsTab';
import { Tabs, Spin, message } from 'antd';
import { useLiveRefresh } from '../hooks/useLiveRefresh';
import { TABLE_PAGE_SIZE } from '../components/TablePagination';
import { useWishlist } from '../hooks/useWishlist';

export const StudentDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const {
    items: savedHostels,
    loading: savedHostelsLoading,
    busyIds: busySavedHostelIds,
    removeSavedHostel,
  } = useWishlist();

  const [stats, setStats] = useState<StudentDashboardStatsData | null>(null);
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

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      <StudentDashboardHeader studentName={user?.name} college={user?.college} />
      <StudentDashboardStats stats={stats} bookingCount={bookings.length} />

      {/* Tabs Layout */}
      <div className="bg-white p-4 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
        <Tabs
          defaultActiveKey="bookings"
          items={[
            {
              key: 'bookings',
              label: <span className="font-bold text-sm px-2">My Bookings ({bookings.length})</span>,
              children: (
                <StudentBookingsTab
                  bookings={bookings}
                  onPay={(booking) => {
                    setSelectedBookingForPay(booking);
                    setPaymentModalOpen(true);
                  }}
                  onOpenReceipt={handleOpenReceipt}
                  onReview={(hostel) => {
                    setReviewHostel(hostel);
                    setReviewModalOpen(true);
                  }}
                  onCancel={handleCancelBooking}
                  onRefresh={() => fetchDashboardData()}
                />
              ),
            },
            {
              key: 'payments',
              label: <span className="font-bold text-sm px-2">Payment History ({payments.length})</span>,
              children: (
                <StudentPaymentHistoryTab
                  payments={payments}
                  page={paymentPage}
                  onPageChange={setPaymentPage}
                  onOpenReceipt={handleOpenReceipt}
                />
              ),
            },
            {
              key: 'saved',
              label: <span className="font-bold text-sm px-2">Saved ({savedHostels.length})</span>,
              children: (
                <StudentSavedHostelsTab
                  items={savedHostels}
                  loading={savedHostelsLoading}
                  busyIds={busySavedHostelIds}
                  onRemove={removeSavedHostel}
                />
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
