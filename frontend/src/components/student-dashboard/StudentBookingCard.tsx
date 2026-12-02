import React from 'react';
import { Button, Popconfirm, Tag } from 'antd';
import { Booking } from '../../types';
import { Calendar, FileText, MapPin, Star } from 'lucide-react';
import dayjs from 'dayjs';

interface StudentBookingCardProps {
  booking: Booking;
  onPay: (booking: Booking) => void;
  onOpenReceipt: (bookingId: string) => void;
  onReview: (hostel: { id: string; name: string }) => void;
  onCancel: (bookingId: string) => void;
}

const BookingStatusTag: React.FC<{ status: string }> = ({ status }) => {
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

export const StudentBookingCard: React.FC<StudentBookingCardProps> = ({
  booking,
  onPay,
  onOpenReceipt,
  onReview,
  onCancel,
}) => (
  <div className="w-full min-w-0 p-4 sm:p-5 rounded-2xl border border-slate-200 hover:border-indigo-200 transition-all bg-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 md:gap-6">
    <div className="w-full min-w-0 md:flex-1 space-y-2">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span className="max-w-full break-all rounded bg-indigo-50 px-2 py-1 font-mono text-xs font-bold leading-4 text-indigo-600">
          #{booking.bookingId}
        </span>
        <BookingStatusTag status={booking.status} />
        {booking.paymentStatus === 'Paid' ? (
          <Tag color="green">PAID</Tag>
        ) : (
          <Tag color="orange">PAYMENT PENDING</Tag>
        )}
      </div>

      <h4 className="break-words text-lg font-bold text-slate-900">{booking.hostelId?.name}</h4>
      <div className="flex min-w-0 flex-col gap-2 text-xs text-slate-500 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
        <span className="flex min-w-0 items-center gap-1">
          <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <span className="break-words">{booking.hostelId?.city}</span>
        </span>
        <span className="min-w-0 break-words">
          Room: {booking.roomId?.roomNumber || 'Assigned'} ({booking.roomId?.roomType})
          {booking.bedNumbers?.length
            ? ` · Beds ${booking.bedNumbers.join(', ')}`
            : booking.bedNumber
            ? ` · Bed ${booking.bedNumber}`
            : ''}
        </span>
        <span className="flex min-w-0 items-start gap-1">
          <Calendar className="mt-0.5 w-3.5 h-3.5 shrink-0 text-slate-400" />
          <span className="break-words">
            {dayjs(booking.checkInDate).format('DD MMM YYYY')} –{' '}
            {dayjs(booking.checkOutDate).format('DD MMM YYYY')} ({booking.totalDays} Days)
          </span>
        </span>
      </div>
      {booking.status === 'Rejected' && booking.rejectionReason && (
        <p className="text-xs text-rose-600">Reason: {booking.rejectionReason}</p>
      )}
    </div>

    <div className="flex w-full min-w-0 flex-col gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between md:w-auto md:shrink-0 md:border-t-0 md:pt-0 md:justify-end md:gap-5">
      <div className="flex items-center justify-between gap-2 sm:block sm:text-right shrink-0 whitespace-nowrap">
        <span className="text-[11px] text-slate-400 block font-medium">Total Rent</span>
        <span className="text-xl font-black text-slate-900 sm:block">
          ₹{booking.totalAmount.toLocaleString()}
        </span>
      </div>

      <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto sm:flex-nowrap sm:justify-end shrink-0">
        {booking.paymentStatus !== 'Paid' &&
          (booking.status === 'Approved' || booking.status === 'Confirmed') && (
            <Button
              type="primary"
              onClick={() => onPay(booking)}
              className="min-w-0 flex-1 justify-center rounded-xl bg-indigo-600 font-bold sm:flex-none"
            >
              Pay Now
            </Button>
          )}

        {booking.paymentStatus === 'Paid' && (
          <Button
            type="default"
            icon={<FileText className="w-4 h-4" />}
            onClick={() => onOpenReceipt(booking._id)}
            className="min-w-0 flex-1 justify-center rounded-xl text-xs font-semibold sm:flex-none"
          >
            Receipt
          </Button>
        )}

        {booking.status === 'Completed' && (
          <Button
            type="default"
            icon={<Star className="w-4 h-4 text-amber-500" />}
            onClick={() => onReview({ id: booking.hostelId._id, name: booking.hostelId.name })}
            className="min-w-0 flex-1 justify-center rounded-xl text-xs font-semibold sm:flex-none"
          >
            Review
          </Button>
        )}

        {booking.status !== 'Cancelled' &&
          booking.status !== 'Completed' &&
          booking.status !== 'CheckedIn' && (
            <Popconfirm
              title="Cancel this booking?"
              description="Are you sure you want to cancel this reservation request?"
              onConfirm={() => onCancel(booking._id)}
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
);
