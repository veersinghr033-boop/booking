import React from 'react';
import { Drawer, Tag } from 'antd';
import { Mail, Phone, Shield } from 'lucide-react';
import dayjs from 'dayjs';
import { Booking } from '../../types';
import { getBookingStatusTag } from '../../utils/statusTags';

interface BookingDetailsDrawerProps {
  booking: Booking | null;
  onClose: () => void;
}

export const BookingDetailsDrawer: React.FC<BookingDetailsDrawerProps> = ({
  booking,
  onClose,
}) => (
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
