import React, { useState, useEffect } from 'react';
import { Modal, DatePicker, Input, Button, Alert, message, Divider, Spin } from 'antd';
import { Hostel, Room } from '../types';
import { useAuth } from '../context/AuthContext';
import { roomApi, bookingApi } from '../services/api';
import dayjs, { Dayjs } from 'dayjs';
import { Calendar, Shield, CreditCard, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';

const { RangePicker } = DatePicker;

interface BookingModalProps {
  open: boolean;
  hostel: Hostel;
  room: Room | null;
  onClose: () => void;
  onBookingSuccess: (booking: any) => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  open,
  hostel,
  room,
  onClose,
  onBookingSuccess,
}) => {
  const { user, isAuthenticated } = useAuth();

  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs] | null>([
    dayjs().add(1, 'day'),
    dayjs().add(31, 'day'),
  ]);

  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [availabilityStatus, setAvailabilityStatus] = useState<{
    available: boolean;
    remainingBeds?: number;
    message?: string;
  } | null>(null);

  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [college, setCollege] = useState('');
  const [idProofNumber, setIdProofNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Sync initial user details
  useEffect(() => {
    if (user) {
      setStudentName(user.name || '');
      setStudentEmail(user.email || '');
      setStudentPhone(user.phone || '');
      setCollege(user.college || '');
    }
  }, [user]);

  // Check availability whenever date range or room changes
  useEffect(() => {
    if (room && dateRange && dateRange[0] && dateRange[1]) {
      const checkAvail = async () => {
        try {
          setCheckingAvailability(true);
          const res = await roomApi.checkAvailability(room._id, {
            checkInDate: dateRange[0].toISOString(),
            checkOutDate: dateRange[1].toISOString(),
          });
          setAvailabilityStatus(res.data);
        } catch (err: any) {
          setAvailabilityStatus({
            available: false,
            message: err.response?.data?.message || 'Error checking availability',
          });
        } finally {
          setCheckingAvailability(false);
        }
      };
      checkAvail();
    }
  }, [room, dateRange]);

  if (!room) return null;

  // Price Calculation
  const totalDays = dateRange && dateRange[0] && dateRange[1]
    ? Math.max(1, dateRange[1].diff(dateRange[0], 'day'))
    : 0;

  let calculatedPrice = 0;
  if (totalDays >= 30) {
    const months = Math.floor(totalDays / 30);
    const remDays = totalDays % 30;
    calculatedPrice = (months * room.pricePerMonth) + (remDays * room.pricePerDay);
  } else {
    calculatedPrice = totalDays * room.pricePerDay;
  }

  const handleSubmitBooking = async () => {
    if (!isAuthenticated) {
      message.warning('Please log in as a student to book a room');
      return;
    }

    if (!dateRange || !dateRange[0] || !dateRange[1]) {
      message.error('Please select both check-in and check-out dates');
      return;
    }

    if (!studentName || !studentEmail || !studentPhone) {
      message.error('Please provide student name, email, and contact number');
      return;
    }

    if (availabilityStatus && !availabilityStatus.available) {
      message.error('Selected room is not available for these dates');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        hostelId: hostel._id,
        roomId: room._id,
        checkInDate: dateRange[0].toISOString(),
        checkOutDate: dateRange[1].toISOString(),
        studentDetails: {
          name: studentName,
          email: studentEmail,
          phone: studentPhone,
          college,
          idProofNumber,
        },
        notes,
      };

      const res = await bookingApi.create(payload);
      if (res.data.success) {
        message.success('Booking request placed successfully!');
        onClose();
        onBookingSuccess(res.data.booking);
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed to submit booking');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={680}
      centered
      className="rounded-2xl overflow-hidden"
    >
      <div className="pt-2">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Hostel Booking Form
            </span>
            <h3 className="text-xl font-bold text-slate-900 mt-0.5">{hostel.name}</h3>
            <p className="text-xs text-slate-500">
              Room {room.roomNumber} ({room.roomType} Sharing) · {hostel.city}
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-400 block font-medium">Standard Rent</span>
            <span className="text-lg font-black text-indigo-600">₹{room.pricePerMonth.toLocaleString()}</span>
            <span className="text-xs text-slate-400">/mo</span>
          </div>
        </div>

        {/* Date Selection */}
        <div className="py-4 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Select Stay Duration (Check-in & Check-out)
            </label>
            <RangePicker
              className="w-full rounded-xl py-2 px-3 border-slate-300"
              value={dateRange}
              disabledDate={(current) => current && current < dayjs().startOf('day')}
              onChange={(dates) => setDateRange(dates as [Dayjs, Dayjs])}
              format="DD MMM YYYY"
            />
          </div>

          {/* Availability Status Banner */}
          {checkingAvailability ? (
            <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-xl text-xs text-slate-500">
              <Spin size="small" /> Checking room bed availability...
            </div>
          ) : availabilityStatus ? (
            availabilityStatus.available ? (
              <div className="flex items-center gap-2 p-3 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 text-xs font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{availabilityStatus.message || 'Room is available for the selected dates!'}</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 p-3 bg-rose-50 text-rose-800 rounded-xl border border-rose-200 text-xs font-medium">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{availabilityStatus.message || 'Room not available for this date range.'}</span>
              </div>
            )
          ) : null}

          {/* Student Info Inputs */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3">
            <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Student / Resident Information
            </h5>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 mb-1">Full Name *</label>
                <Input
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Enter full name"
                  className="rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">Email Address *</label>
                <Input
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  placeholder="Enter email"
                  className="rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">Phone Number *</label>
                <Input
                  value={studentPhone}
                  onChange={(e) => setStudentPhone(e.target.value)}
                  placeholder="Contact phone"
                  className="rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">College / Organization</label>
                <Input
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  placeholder="e.g. NIT, IIT, Infosys"
                  className="rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-600 mb-1">ID Proof Number (College ID / Aadhaar)</label>
              <Input
                value={idProofNumber}
                onChange={(e) => setIdProofNumber(e.target.value)}
                placeholder="ID proof number for verification"
                className="rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 mb-1">Special Requests / Notes</label>
              <Input.TextArea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any dietary preferences, floor preference, or arrival time notes..."
                className="rounded-lg"
              />
            </div>
          </div>

          {/* Price Breakdown */}
          <div className="bg-indigo-50/70 p-4 rounded-xl border border-indigo-100 space-y-2">
            <div className="flex justify-between text-xs text-slate-600">
              <span>Stay Duration</span>
              <span className="font-semibold text-slate-800">{totalDays} Nights / Days</span>
            </div>
            <div className="flex justify-between text-xs text-slate-600">
              <span>Daily Rate Equivalent</span>
              <span className="font-semibold text-slate-800">₹{room.pricePerDay} / day</span>
            </div>
            <div className="flex justify-between text-xs text-slate-600">
              <span>Security Deposit & Amenities</span>
              <span className="font-semibold text-emerald-600">Included (Free)</span>
            </div>
            <Divider className="my-2 border-indigo-200" />
            <div className="flex justify-between items-center">
              <span className="text-sm font-bold text-slate-900">Total Calculated Amount</span>
              <span className="text-2xl font-black text-indigo-700">₹{calculatedPrice.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 flex items-center justify-end gap-3">
          <Button onClick={onClose} size="large" className="rounded-xl">
            Cancel
          </Button>
          <Button
            type="primary"
            size="large"
            loading={submitting}
            disabled={availabilityStatus ? !availabilityStatus.available : false}
            onClick={handleSubmitBooking}
            className="rounded-xl bg-indigo-600 hover:bg-indigo-700 font-bold px-6 shadow-md shadow-indigo-100 flex items-center gap-2"
          >
            <span>Proceed to Confirmation & Payment</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </Modal>
  );
};
