import React, { useEffect, useState } from 'react';
import {
  Button,
  Drawer,
  InputNumber,
  message,
  Popconfirm,
  Select,
  Tag,
  Timeline,
} from 'antd';
import { isAxiosError } from 'axios';
import { Mail, Phone, Shield } from 'lucide-react';
import dayjs from 'dayjs';
import { Booking, RefundStatus } from '../../types';
import { bookingApi } from '../../services/api';
import { getBookingStatusTag } from '../../utils/statusTags';

interface BookingDetailsDrawerProps {
  booking: Booking | null;
  onClose: () => void;
  onRefresh: () => Promise<void>;
  readOnly?: boolean;
}

const refundStatuses: RefundStatus[] = ['NotRequired', 'Pending', 'Processing', 'Refunded', 'Failed'];

export const BookingDetailsDrawer: React.FC<BookingDetailsDrawerProps> = ({
  booking,
  onClose,
  onRefresh,
  readOnly = false,
}) => {
  const [refundStatus, setRefundStatus] = useState<RefundStatus>('NotRequired');
  const [refundAmount, setRefundAmount] = useState<number | null>(null);
  const [savingRefund, setSavingRefund] = useState(false);
  const [decidingReschedule, setDecidingReschedule] = useState(false);

  useEffect(() => {
    setRefundStatus(booking?.refundStatus || 'NotRequired');
    setRefundAmount(booking?.refundAmount ?? null);
  }, [booking]);

  const pendingRequest = booking?.rescheduleHistory
    ?.slice()
    .reverse()
    .find((request) => request.status === 'Pending');

  const handleRescheduleDecision = async (decision: 'Approved' | 'Rejected') => {
    if (!booking || !pendingRequest?._id) {
      message.error('Reschedule request details are unavailable');
      return;
    }

    try {
      setDecidingReschedule(true);
      const response = await bookingApi.decideReschedule(booking._id, pendingRequest._id, {
        decision,
      });
      if (!response.data.success) {
        message.error(response.data.message || `Could not ${decision.toLowerCase()} reschedule`);
        return;
      }
      message.success(`Reschedule request ${decision.toLowerCase()}`);
      await onRefresh();
      onClose();
    } catch (error) {
      const errorMessage = isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : undefined;
      message.error(errorMessage || `Could not ${decision.toLowerCase()} reschedule`);
    } finally {
      setDecidingReschedule(false);
    }
  };

  const handleSaveRefund = async () => {
    if (!booking) return;
    try {
      setSavingRefund(true);
      const response = await bookingApi.updateRefund(booking._id, {
        refundStatus,
        refundAmount: refundAmount ?? undefined,
      });
      if (!response.data.success) {
        message.error(response.data.message || 'Could not update refund');
        return;
      }
      message.success('Refund details updated');
      await onRefresh();
    } catch (error) {
      const errorMessage = isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : undefined;
      message.error(errorMessage || 'Could not update refund');
    } finally {
      setSavingRefund(false);
    }
  };

  return (
    <Drawer
      open={!!booking}
      onClose={onClose}
      title={
        booking ? (
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-indigo-600" />
            <span>Booking #{booking.bookingId}</span>
          </div>
        ) : null
      }
      width={420}
    >
      {booking && (
        <div className="space-y-5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {getBookingStatusTag(booking.status)}
            <Tag color={booking.paymentStatus === 'Paid' ? 'green' : 'orange'} className="font-bold m-0">
              {booking.paymentStatus.toUpperCase()}
            </Tag>
          </div>

          {pendingRequest && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                  Reschedule awaiting approval
                </span>
                <p className="mt-1 font-semibold text-slate-800">
                  {dayjs(pendingRequest.requestedCheckInDate).format('DD MMM YYYY')} –{' '}
                  {dayjs(pendingRequest.requestedCheckOutDate).format('DD MMM YYYY')}
                </p>
                {pendingRequest.reason && (
                  <p className="mt-1 text-slate-600">Reason: {pendingRequest.reason}</p>
                )}
              </div>
              {!readOnly && (
                <div className="flex gap-2">
                  <Button
                    type="primary"
                    loading={decidingReschedule}
                    disabled={!pendingRequest._id}
                    onClick={() => handleRescheduleDecision('Approved')}
                    className="rounded-xl bg-indigo-600 font-bold"
                  >
                    Approve
                  </Button>
                  <Popconfirm
                    title="Reject this reschedule request?"
                    description="The current booking dates will remain unchanged."
                    onConfirm={() => handleRescheduleDecision('Rejected')}
                    okText="Reject"
                    cancelText="Keep request"
                    okButtonProps={{ danger: true, loading: decidingReschedule }}
                  >
                    <Button danger loading={decidingReschedule} disabled={!pendingRequest._id} className="rounded-xl font-bold">
                      Reject
                    </Button>
                  </Popconfirm>
                </div>
              )}
            </div>
          )}

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 block">
              Student / Resident Details
            </span>
            <p className="text-base font-bold text-slate-900">{booking.studentDetails?.name}</p>
            <div className="space-y-1 text-slate-600">
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>{booking.studentDetails?.email}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span>{booking.studentDetails?.phone}</span>
              </p>
              {booking.studentDetails?.college && (
                <p>
                  <span className="font-semibold text-slate-700">College/Org:</span>{' '}
                  {booking.studentDetails.college}
                </p>
              )}
              {booking.studentDetails?.idProofNumber && (
                <p>
                  <span className="font-semibold text-slate-700">
                    {booking.studentDetails.idProofType || 'ID Proof'}:
                  </span>{' '}
                  <span className="font-mono">{booking.studentDetails.idProofNumber}</span>
                </p>
              )}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 block">
              Room & Stay Timeline
            </span>
            <p className="font-bold text-slate-900">
              Room {booking.roomId?.roomNumber} ({booking.roomId?.roomType})
            </p>
            <p className="text-slate-600">
              Scheduled: {dayjs(booking.checkInDate).format('DD MMM YYYY')} –{' '}
              {dayjs(booking.checkOutDate).format('DD MMM YYYY')} ({booking.totalDays} days)
            </p>
            {booking.checkInActual && (
              <p className="text-emerald-700 font-semibold">
                Checked In: {dayjs(booking.checkInActual).format('DD MMM YYYY, hh:mm A')}
              </p>
            )}
            {booking.checkOutActual && (
              <p className="text-indigo-700 font-semibold">
                Checked Out: {dayjs(booking.checkOutActual).format('DD MMM YYYY, hh:mm A')}
              </p>
            )}
            <div className="pt-2 border-t border-slate-100 flex justify-between items-center">
              <span className="text-slate-500">Total Amount</span>
              <span className="text-lg font-black text-indigo-700">
                ₹{booking.totalAmount.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 block">
              Refund
            </span>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">Current status</span>
              <Tag color={booking.refundStatus === 'Failed' ? 'error' : 'purple'} className="m-0 font-bold">
                {booking.refundStatus.toUpperCase()}
                {booking.refundAmount !== undefined &&
                  ` · ₹${booking.refundAmount.toLocaleString()}`}
              </Tag>
            </div>
            <Select
              aria-label="Refund status"
              value={refundStatus}
              onChange={setRefundStatus}
              disabled={readOnly}
              className="w-full"
              options={refundStatuses.map((status) => ({ value: status, label: status }))}
            />
            <InputNumber
              aria-label="Refund amount"
              value={refundAmount}
              onChange={(value) => setRefundAmount(typeof value === 'number' ? value : null)}
              min={0}
              max={booking.totalAmount}
              precision={2}
              prefix="₹"
              placeholder="Refund amount"
              disabled={readOnly}
              className="w-full"
            />
            {!readOnly && (
              <Button
                type="primary"
                block
                loading={savingRefund}
                onClick={handleSaveRefund}
                className="rounded-xl bg-indigo-600 font-bold"
              >
                Save refund
              </Button>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 block">
              Activity
            </span>
            {booking.statusHistory?.length ? (
              <Timeline
                items={booking.statusHistory
                  .slice()
                  .reverse()
                  .map((activity) => ({
                    children: (
                      <div className="space-y-1">
                        <p className="font-semibold text-slate-800">
                          {activity.previousStatus} → {activity.newStatus}
                        </p>
                        <p className="text-slate-500">
                          {dayjs(activity.timestamp).format('DD MMM YYYY, hh:mm A')} · Changed by{' '}
                          {activity.changedBy}
                        </p>
                        {activity.reason && <p className="text-slate-600">Reason: {activity.reason}</p>}
                      </div>
                    ),
                  }))}
              />
            ) : (
              <p className="text-slate-500">No activity recorded yet.</p>
            )}
          </div>

          {booking.notes && (
            <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200/80 space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 block">
                Student Notes
              </span>
              <p className="text-slate-700">{booking.notes}</p>
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
};
