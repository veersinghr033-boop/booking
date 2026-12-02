import React from 'react';
import { AdminAnalyticsSection, BookingBreakdown, RevenuePoint } from '../AdminAnalyticsSection';
import { Button, Tag } from 'antd';
import { Hostel, Payment } from '../../types';
import dayjs from 'dayjs';

interface OverviewTabProps {
  revenueChart: RevenuePoint[];
  bookingsBreakdown: BookingBreakdown;
  totalRevenue: number;
  pendingHostels: Hostel[];
  payments: Payment[];
  onNavigate: (tab: string) => void;
  onHostelStatusChange: (hostelId: string, status: string) => void;
  onRejectHostel: (hostelId: string) => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  revenueChart,
  bookingsBreakdown,
  totalRevenue,
  pendingHostels,
  payments,
  onNavigate,
  onHostelStatusChange,
  onRejectHostel,
}) => (
  <div className="space-y-6 pt-2">
    <AdminAnalyticsSection
      revenueChart={revenueChart}
      bookings={bookingsBreakdown}
      totalRevenue={totalRevenue}
      title="Platform Revenue Trend"
    />

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="rounded-2xl border border-slate-200 p-5 bg-white">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Pending Hostel Queue</h3>
            <p className="text-xs text-slate-500">Latest properties awaiting verification</p>
          </div>
          <Button
            type="link"
            size="small"
            onClick={() => onNavigate('approvals')}
            className="font-semibold text-indigo-600 p-0"
          >
            View all ({pendingHostels.length})
          </Button>
        </div>

        {pendingHostels.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl">
            All hostel registrations have been reviewed.
          </div>
        ) : (
          <div className="space-y-3">
            {pendingHostels.slice(0, 3).map((hostel) => (
              <div
                key={hostel._id}
                className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-bold text-sm text-slate-900 truncate">{hostel.name}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {hostel.city}, {hostel.state} · ₹{hostel.startingPrice}/mo
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="small"
                    type="primary"
                    onClick={() => onHostelStatusChange(hostel._id, 'approved')}
                    className="rounded-lg bg-emerald-600 hover:bg-emerald-700 font-semibold text-xs"
                  >
                    Approve
                  </Button>
                  <Button
                    size="small"
                    danger
                    onClick={() => onRejectHostel(hostel._id)}
                    className="rounded-lg font-semibold text-xs"
                  >
                    Reject
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 p-5 bg-white">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Recent Transactions</h3>
            <p className="text-xs text-slate-500">Latest Razorpay settlements & receipts</p>
          </div>
          <Button
            type="link"
            size="small"
            onClick={() => onNavigate('payments')}
            className="font-semibold text-indigo-600 p-0"
          >
            All payments ({payments.length})
          </Button>
        </div>

        {payments.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl">
            No transactions recorded yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {payments.slice(0, 4).map((payment) => {
              const hostelName =
                typeof payment.hostelId === 'object' && payment.hostelId
                  ? payment.hostelId.name
                  : 'Hostel';
              const studentName =
                typeof payment.studentId === 'object' && payment.studentId
                  ? payment.studentId.name
                  : 'Student';

              return (
                <div
                  key={payment._id}
                  className="p-3 rounded-xl border border-slate-100 hover:border-indigo-100 bg-slate-50/60 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {studentName} · {hostelName}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 truncate">
                      {payment.receiptNumber} ·{' '}
                      {payment.paidAt ? dayjs(payment.paidAt).format('DD MMM YYYY') : 'Pending'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-black text-sm text-indigo-700">
                      ₹{payment.amount.toLocaleString()}
                    </span>
                    <Tag
                      color={payment.status === 'Paid' ? 'green' : 'orange'}
                      className="m-0 text-[10px] font-bold"
                    >
                      {payment.status.toUpperCase()}
                    </Tag>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  </div>
);
