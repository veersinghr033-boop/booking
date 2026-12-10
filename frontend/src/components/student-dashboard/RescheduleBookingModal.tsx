import React, { useState } from 'react';
import { Button, DatePicker, Input, message, Modal } from 'antd';
import { isAxiosError } from 'axios';
import dayjs, { Dayjs } from 'dayjs';
import { Booking } from '../../types';
import { bookingApi } from '../../services/api';

const { RangePicker } = DatePicker;
const { TextArea } = Input;

interface RescheduleBookingModalProps {
  booking: Booking;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const RescheduleBookingModal: React.FC<RescheduleBookingModalProps> = ({
  booking,
  open,
  onClose,
  onSuccess,
}) => {
  const [dates, setDates] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const requestedNights =
    dates?.[0] && dates[1] ? dates[1].startOf('day').diff(dates[0].startOf('day'), 'day') : 0;
  const oldNights = dayjs(booking.checkOutDate)
    .startOf('day')
    .diff(dayjs(booking.checkInDate).startOf('day'), 'day');

  const handleClose = () => {
    setDates(null);
    setReason('');
    onClose();
  };

  const handleSubmit = async () => {
    if (!dates?.[0] || !dates[1] || requestedNights < 1) {
      message.error('Select valid check-in and check-out dates');
      return;
    }

    try {
      setSubmitting(true);
      const response = await bookingApi.reschedule(booking._id, {
        checkInDate: dates[0].format('YYYY-MM-DD'),
        checkOutDate: dates[1].format('YYYY-MM-DD'),
        reason: reason.trim() || undefined,
      });
      if (!response.data.success) {
        message.error(response.data.message || 'Could not submit reschedule request');
        return;
      }
      message.success('Reschedule request sent to the hostel');
      handleClose();
      onSuccess();
    } catch (error) {
      const errorMessage = isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : undefined;
      message.error(errorMessage || 'Could not submit reschedule request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={<span className="font-bold text-slate-900">Reschedule your stay</span>}
      open={open}
      onCancel={handleClose}
      footer={null}
      width={560}
      style={{ maxWidth: 'calc(100vw - 32px)' }}
      destroyOnClose
    >
      <div className="space-y-4 pt-2">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Current stay</p>
            <p className="mt-1 text-xs font-semibold text-slate-800">
              {dayjs(booking.checkInDate).format('DD MMM YYYY')} –{' '}
              {dayjs(booking.checkOutDate).format('DD MMM YYYY')}
            </p>
            <p className="text-xs text-slate-500">{oldNights} nights</p>
          </div>
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">New stay</p>
            <p className="mt-1 text-xs font-semibold text-slate-800">
              {dates?.[0] && dates[1]
                ? `${dates[0].format('DD MMM YYYY')} – ${dates[1].format('DD MMM YYYY')}`
                : 'Choose new dates'}
            </p>
            <p className="text-xs text-slate-500">
              {requestedNights > 0 ? `${requestedNights} nights` : '—'}
            </p>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
            New check-in and check-out
          </label>
          <RangePicker
            value={dates}
            onChange={(value) => setDates(value)}
            disabledDate={(current) => current.isBefore(dayjs(), 'day')}
            format="DD MMM YYYY"
            className="w-full"
            placeholder={['Check-in', 'Check-out']}
            allowClear
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
            Reason <span className="font-normal normal-case text-slate-400">(optional)</span>
          </label>
          <TextArea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={300}
            showCount
            rows={3}
            placeholder="Tell the hostel why you need to change your dates"
          />
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button onClick={handleClose} className="rounded-xl">
            Keep current dates
          </Button>
          <Button
            type="primary"
            loading={submitting}
            onClick={handleSubmit}
            className="rounded-xl bg-indigo-600 font-bold"
          >
            Send request
          </Button>
        </div>
      </div>
    </Modal>
  );
};
