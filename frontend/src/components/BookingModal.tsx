import React, { useState, useEffect } from 'react';
import { Modal, DatePicker, Input, Button, Alert, message, Divider, Spin } from 'antd';
import { Hostel, Room } from '../types';
import { useAuth } from '../context/AuthContext';
import { roomApi, bookingApi } from '../services/api';
import dayjs, { Dayjs } from 'dayjs';
import { Calendar, Shield, CreditCard, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import { useLiveRefresh } from '../hooks/useLiveRefresh';
import {
  calculateCalendarMonthPrice,
  getCalendarMonthDailyRates,
} from '../utils/pricing';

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

  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null]>([
    dayjs().add(1, 'day'),
    dayjs().add(31, 'day'),
  ]);

  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [availabilityStatus, setAvailabilityStatus] = useState<{
    available: boolean;
    remainingBeds?: number;
    message?: string;
    bookedBedNumbers?: number[];
    availableBedNumbers?: number[];
  } | null>(null);
  const [selectedBedNumbers, setSelectedBedNumbers] = useState<number[]>([]);

  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [college, setCollege] = useState('');
  const [idProofNumber, setIdProofNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleStayDatesChange = (nextDateRange: [Dayjs | null, Dayjs | null]) => {
    setSelectedBedNumbers([]);
    setAvailabilityStatus(null);
    setDateRange(nextDateRange);
  };

  const handleCheckInChange = (checkIn: Dayjs | null) => {
    const checkOut = dateRange[1];
    handleStayDatesChange([
      checkIn,
      checkIn && checkOut && checkOut.isAfter(checkIn, 'day') ? checkOut : null,
    ]);
  };

  // Sync initial user details
  useEffect(() => {
    if (user) {
      setStudentName(user.name || '');
      setStudentEmail(user.email || '');
      setStudentPhone(user.phone || '');
      setCollege(user.college || '');
    }
  }, [user]);

  const refreshAvailability = async (clearSelection: boolean, silent: boolean) => {
    const [checkInDate, checkOutDate] = dateRange;
    if (!room || !checkInDate || !checkOutDate) return;

    try {
      if (!silent) setCheckingAvailability(true);
      const res = await roomApi.checkAvailability(room._id, {
        checkInDate: checkInDate.format(),
        checkOutDate: checkOutDate.format(),
      });
      setAvailabilityStatus(res.data);
      if (clearSelection) {
        setSelectedBedNumbers([]);
      } else {
        setSelectedBedNumbers((selected) =>
          selected.filter((number) => res.data.availableBedNumbers?.includes(number))
        );
      }
    } catch (err: any) {
      setAvailabilityStatus({
        available: false,
        message: err.response?.data?.message || 'Error checking availability',
      });
      setSelectedBedNumbers([]);
    } finally {
      if (!silent) setCheckingAvailability(false);
    }
  };

  useEffect(() => {
    void refreshAvailability(true, false);
  }, [room, dateRange]);

  useLiveRefresh(() => refreshAvailability(false, true), 15000, open && Boolean(room));

  if (!room) return null;

  // Price Calculation
  const totalDays = dateRange[0] && dateRange[1]
    ? Math.max(1, dateRange[1].diff(dateRange[0], 'day'))
    : 0;

  const pricePerBed = dateRange[0]
    ? calculateCalendarMonthPrice(room.pricePerMonth, dateRange[0], totalDays)
    : 0;
  const calculatedPrice =
    Math.round((pricePerBed * selectedBedNumbers.length + Number.EPSILON) * 100) / 100;
  const dailyRates = dateRange[0] && totalDays > 0
    ? getCalendarMonthDailyRates(room.pricePerMonth, dateRange[0], totalDays)
    : [];
  const distinctDailyRates = Array.from(new Set(dailyRates.map(({ rate }) => rate))).sort(
    (a, b) => a - b
  );
  const dailyRateSummary =
    distinctDailyRates.length === 0
      ? 'Select dates to see the daily rate'
      : distinctDailyRates.length === 1
      ? `₹${distinctDailyRates[0].toLocaleString(undefined, { maximumFractionDigits: 2 })}/day`
      : `₹${distinctDailyRates[0].toLocaleString(undefined, {
          maximumFractionDigits: 2,
        })} - ₹${distinctDailyRates[distinctDailyRates.length - 1].toLocaleString(undefined, {
          maximumFractionDigits: 2,
        })}/day (varies by month)`;

  const handleSubmitBooking = async () => {
    if (!isAuthenticated) {
      message.warning('Please log in as a student to book a room');
      return;
    }

    const [checkInDate, checkOutDate] = dateRange;
    if (!checkInDate || !checkOutDate) {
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

    if (selectedBedNumbers.length === 0) {
      message.warning('Please select at least one available bed');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        hostelId: hostel._id,
        roomId: room._id,
        bedNumbers: selectedBedNumbers,
        checkInDate: checkInDate.format(),
        checkOutDate: checkOutDate.format(),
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
        message.success('Booking request submitted. You can pay after the hostel admin approves it.');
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
      className="booking-modal rounded-2xl overflow-hidden"
    >
      <div className="pt-2">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between pb-4 border-b border-slate-100">
          <div className="min-w-0">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Select Your Beds
            </span>
            <h3 className="text-xl font-bold text-slate-900 mt-0.5 break-words">{hostel.name}</h3>
            <p className="text-xs text-slate-500">
              Room {room.roomNumber} ({room.roomType} Sharing) · {hostel.city}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <span className="text-xs text-slate-400 block font-medium">Rent per Bed</span>
            <span className="text-lg font-black text-indigo-600">₹{room.pricePerMonth.toLocaleString()}</span>
            <span className="text-xs text-slate-400">/mo</span>
          </div>
        </div>

        {/* Date Selection */}
        <div className="py-4 space-y-4">
          <Alert
            type="info"
            showIcon
            message={
              selectedBedNumbers.length > 0
                ? `This request reserves ${selectedBedNumbers.length} bed${selectedBedNumbers.length === 1 ? '' : 's'} in Room ${room.roomNumber}`
                : `Select one or more beds in Room ${room.roomNumber}`
            }
            description={`This room has ${room.capacity} beds. Available beds are checked for your selected dates.`}
          />
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Select Stay Duration (Check-in & Check-out)
            </label>
            <div className="hidden md:block">
              <RangePicker
                className="w-full rounded-xl py-2 px-3 border-slate-300"
                value={dateRange}
                disabledDate={(current) => current && current < dayjs().startOf('day')}
                onChange={(dates) =>
                  handleStayDatesChange([
                    dates?.[0] ?? null,
                    dates?.[1] ?? null,
                  ])
                }
                format="DD MMM YYYY"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 md:hidden">
              <DatePicker
                className="w-full rounded-xl py-2 px-3 border-slate-300"
                classNames={{ popup: { root: 'booking-date-picker-dropdown' } }}
                value={dateRange[0]}
                placeholder="Check-in date"
                format="DD MMM YYYY"
                disabledDate={(current) => current && current < dayjs().startOf('day')}
                onChange={handleCheckInChange}
              />
              <DatePicker
                className="w-full rounded-xl py-2 px-3 border-slate-300"
                classNames={{ popup: { root: 'booking-date-picker-dropdown' } }}
                value={dateRange[1]}
                placeholder="Check-out date"
                format="DD MMM YYYY"
                disabled={!dateRange[0]}
                disabledDate={(current) =>
                  current &&
                  (current < dayjs().startOf('day') ||
                    Boolean(dateRange[0] && !current.isAfter(dateRange[0], 'day')))
                }
                onChange={(checkOut) =>
                  handleStayDatesChange([dateRange[0], checkOut])
                }
              />
            </div>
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
                <span>
                  {availabilityStatus.remainingBeds} empty bed
                  {availabilityStatus.remainingBeds === 1 ? '' : 's'} available in this room for your selected dates.
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 p-3 bg-rose-50 text-rose-800 rounded-xl border border-rose-200 text-xs font-medium">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{availabilityStatus.message || 'Room not available for this date range.'}</span>
              </div>
            )
          ) : null}

          {availabilityStatus?.bookedBedNumbers && availabilityStatus.availableBedNumbers && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h5 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Select Bed(s)
                </h5>
                <div className="flex gap-3 text-[11px] text-slate-600">
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 rounded-sm bg-emerald-500" /> Available
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 rounded-sm bg-rose-500" /> Booked
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                {Array.from({ length: room.capacity }, (_, index) => index + 1).map((bedNumber) => {
                  const isBooked = availabilityStatus.bookedBedNumbers?.includes(bedNumber) ?? false;
                  const isAvailable = availabilityStatus.availableBedNumbers?.includes(bedNumber) ?? false;
                  const isSelected = selectedBedNumbers.includes(bedNumber);

                  return (
                    <button
                      key={bedNumber}
                      type="button"
                      disabled={!isAvailable || checkingAvailability}
                      aria-pressed={isSelected}
                      aria-label={`Bed ${bedNumber}${isBooked ? ', booked' : isSelected ? ', selected' : ', available'}`}
                      onClick={() =>
                        setSelectedBedNumbers((current) =>
                          current.includes(bedNumber)
                            ? current.filter((number) => number !== bedNumber)
                            : [...current, bedNumber].sort((a, b) => a - b)
                        )
                      }
                      className={`rounded-lg border px-3 py-2 text-sm font-bold transition-colors ${
                        isSelected
                          ? 'border-indigo-700 bg-indigo-600 text-white'
                          : isBooked
                          ? 'border-rose-300 bg-rose-100 text-rose-700 cursor-not-allowed'
                          : 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      Bed {bedNumber}
                      <span className="block text-[10px] font-medium">
                        {isSelected ? 'Selected' : isBooked ? 'Booked' : 'Available'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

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
              <span>Daily rate per bed</span>
              <span className="font-semibold text-slate-800">
                {dailyRateSummary}
              </span>
            </div>
            <div className="flex justify-between text-xs text-slate-600">
              <span>Number of beds</span>
              <span className="font-semibold text-slate-800">
                {selectedBedNumbers.length} bed{selectedBedNumbers.length === 1 ? '' : 's'}
              </span>
            </div>
            <div className="flex justify-between text-xs text-slate-600">
              <span>Security Deposit & Amenities</span>
              <span className="font-semibold text-emerald-600">Included (Free)</span>
            </div>
            <Divider className="my-2 border-indigo-200" />
            <div className="flex justify-between items-center">
              <span className="text-sm font-bold text-slate-900">Total Calculated Amount</span>
              <span className="text-2xl font-black text-indigo-700">
                ₹{calculatedPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3">
          <Button onClick={onClose} size="large" className="rounded-xl">
            Cancel
          </Button>
          <Button
            type="primary"
            size="large"
            loading={submitting}
            disabled={
              checkingAvailability ||
              !availabilityStatus?.available ||
              selectedBedNumbers.length === 0
            }
            onClick={handleSubmitBooking}
            className="w-full sm:w-auto justify-center rounded-xl bg-indigo-600 hover:bg-indigo-700 font-bold px-6 shadow-md shadow-indigo-100 flex items-center gap-2"
          >
            <span>
              Request {selectedBedNumbers.length} Bed{selectedBedNumbers.length === 1 ? '' : 's'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </Modal>
  );
};
