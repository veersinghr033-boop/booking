import React, { useEffect, useState } from 'react';
import { Button, Popconfirm, Tag } from 'antd';
import { Booking } from '../../types';
import { Calendar, FileText, MapPin, Star } from 'lucide-react';
import dayjs from 'dayjs';
import { getBookingStatusTag } from '../../utils/statusTags';
import { RescheduleBookingModal } from './RescheduleBookingModal';

interface StudentBookingCardProps {
  booking: Booking;
  onPay: (booking: Booking) => void;
  onOpenReceipt: (bookingId: string) => void;
  onReview: (hostel: { id: string; name: string }) => void;
  onCancel: (bookingId: string) => void;
  onRefresh: () => void;
}

const getCancellationFee = (booking: Booking, now: dayjs.Dayjs) => {
  const hoursUntilCheckIn = dayjs(booking.checkInDate).diff(now, 'hour', true);
  if (hoursUntilCheckIn >= 24 * 7) {
    return { tier: '7 or more days before check-in · 10%', percentage: 0.1 };
  }
  if (hoursUntilCheckIn >= 24) {
    return { tier: '1 to 7 days before check-in · 25%', percentage: 0.25 };
  }
  if (hoursUntilCheckIn > 0) {
    return { tier: 'Under 24 hours before check-in · 50%', percentage: 0.5 };
  }
  return { tier: 'After check-in time · 100%', percentage: 1 };
};

const formatCountdown = (milliseconds: number) => {
  const totalMinutes = Math.floor(milliseconds / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  return days > 0 ? `${days}d ${hours}h ${minutes}m` : `${hours}h ${minutes}m`;
};

export const StudentBookingCard: React.FC<StudentBookingCardProps> = ({
  booking,
  onPay,
  onOpenReceipt,
  onReview,
  onCancel,
  onRefresh,
}) => {
  const [now, setNow] = useState(() => dayjs());
  const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(dayjs()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const pendingReschedule = booking.rescheduleHistory
    ?.slice()
    .reverse()
    .find((request) => request.status === 'Pending');
  const paymentTimeLeft = booking.paymentDeadline
    ? dayjs(booking.paymentDeadline).diff(now)
    : null;
  const cancellationFee = getCancellationFee(booking, now);
  const estimatedCancellationCharge =
    Math.round(booking.totalAmount * cancellationFee.percentage * 100) / 100;

  return (
    <>
      <div className="w-full min-w-0 p-4 sm:p-5 rounded-2xl border border-slate-200 hover:border-indigo-200 transition-all bg-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 md:gap-6">
        <div className="w-full min-w-0 md:flex-1 space-y-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="max-w-full break-all rounded bg-indigo-50 px-2 py-1 font-mono text-xs font-bold leading-4 text-indigo-600">
              #{booking.bookingId}
            </span>
            {getBookingStatusTag(booking.status)}
            {booking.paymentStatus === 'Paid' ? (
              <Tag color="green">PAID</Tag>
            ) : (
              <Tag color="orange">PAYMENT PENDING</Tag>
            )}
            {booking.refundStatus !== 'NotRequired' && (
              <Tag color={booking.refundStatus === 'Failed' ? 'error' : 'purple'}>
                REFUND {booking.refundStatus.toUpperCase()}
                {booking.refundAmount !== undefined &&
                  ` · ₹${booking.refundAmount.toLocaleString()}`}
              </Tag>
            )}
          </div>

          {booking.status === 'Approved' &&
            booking.paymentStatus !== 'Paid' &&
            paymentTimeLeft !== null && (
              <p
                className={`text-xs font-semibold ${
                  paymentTimeLeft < 6 * 60 * 60 * 1000 ? 'text-rose-600' : 'text-amber-700'
                }`}
              >
                {paymentTimeLeft <= 0
                  ? 'Payment window expired'
                  : `Payment deadline in ${formatCountdown(paymentTimeLeft)}`}
              </p>
            )}

          {pendingReschedule && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              <p className="font-bold">Reschedule awaiting hostel approval</p>
              <p>
                Requested:{' '}
                {dayjs(pendingReschedule.requestedCheckInDate).format('DD MMM YYYY')} –{' '}
                {dayjs(pendingReschedule.requestedCheckOutDate).format('DD MMM YYYY')}
              </p>
            </div>
          )}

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

            {booking.status === 'Approved' || booking.status === 'Confirmed' ? (
              !pendingReschedule && (
                <Button
                  onClick={() => setRescheduleModalOpen(true)}
                  className="min-w-0 flex-1 justify-center rounded-xl text-xs font-semibold sm:flex-none"
                >
                  Reschedule
                </Button>
              )
            ) : null}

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
              booking.status !== 'CheckedIn' &&
              booking.status !== 'InProgress' &&
              booking.status !== 'CheckedOut' &&
              booking.status !== 'NoShow' &&
              booking.status !== 'Expired' && (
                <Popconfirm
                  title="Cancel this booking?"
                  description={
                    <span>
                      Cancellation fee tier: {cancellationFee.tier}. Estimated charge:{' '}
                      <strong>₹{estimatedCancellationCharge.toLocaleString()}</strong>
                    </span>
                  }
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

      <RescheduleBookingModal
        booking={booking}
        open={rescheduleModalOpen}
        onClose={() => setRescheduleModalOpen(false)}
        onSuccess={() => {
          setRescheduleModalOpen(false);
          onRefresh();
        }}
      />
    </>
  );
};
