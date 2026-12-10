import React from 'react';
import { Booking } from '../../types';
import { Input, Button, Empty } from 'antd';
import { Search, Eye } from 'lucide-react';
import dayjs from 'dayjs';
import { getBookingStatusTag } from '../../utils/statusTags';
import { TablePagination } from '../TablePagination';

interface BookingsTabProps {
  bookings: Booking[];
  visibleBookings: Booking[];
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  readOnly?: boolean;
  onStatusFilterChange: (status: string) => void;
  page: number;
  onPageChange: (page: number) => void;
  onViewBooking: (booking: Booking) => void;
  onUpdateStatus: (bookingId: string, status: Booking['status']) => void;
  onRejectBooking: (bookingId: string) => void;
}

const statusFilters = [
  'all',
  'Pending',
  'Approved',
  'Confirmed',
  'CheckedIn',
  'InProgress',
  'CheckedOut',
  'NoShow',
  'Expired',
  'Completed',
  'Cancelled',
];

export const BookingsTab: React.FC<BookingsTabProps> = ({
  bookings,
  visibleBookings,
  search,
  onSearchChange,
  statusFilter,
  readOnly = false,
  onStatusFilterChange,
  page,
  onPageChange,
  onViewBooking,
  onUpdateStatus,
  onRejectBooking,
}) => (
  <div className="space-y-4 pt-2">
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
      <Input
        prefix={<Search className="w-4 h-4 text-slate-400" />}
        placeholder="Search booking ID, student name, phone, or room..."
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        allowClear
        className="md:max-w-xs rounded-xl"
      />
      <div className="flex flex-wrap items-center gap-1.5">
        {statusFilters.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => onStatusFilterChange(status)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              statusFilter === status
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {status === 'all' ? 'All' : status === 'CheckedIn' ? 'Checked In' : status}
          </button>
        ))}
      </div>
    </div>

    {bookings.length === 0 ? (
      <Empty description="No booking requests match your filter" className="py-12" />
    ) : (
      <>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="responsive-data-table w-full min-w-[1150px] table-fixed text-left text-sm">
            <thead className="bg-slate-50">
              <tr className="border-b border-slate-200 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                <th className="w-[13%] py-3 px-3">Booking ID</th>
                <th className="w-[18%] py-3 px-3">Student</th>
                <th className="w-[14%] py-3 px-3">Room & Bed</th>
                <th className="w-[16%] py-3 px-3">Stay Dates</th>
                <th className="w-[10%] py-3 px-3">Total Rent</th>
                <th className="w-[14%] py-3 px-3">Status</th>
                <th className="w-[15%] py-3 px-3 text-right">
                  {readOnly ? 'Details' : 'Actions'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleBookings.map((booking) => (
                <tr
                  key={booking._id}
                  className="align-middle transition-colors hover:bg-indigo-50/40"
                >
                  <td
                    data-label="Booking ID"
                    className="py-3.5 px-3 font-mono text-xs font-bold text-indigo-600"
                  >
                    #{booking.bookingId}
                  </td>
                  <td data-label="Student" className="py-3.5 px-3">
                    <span className="font-bold text-slate-900 block">
                      {booking.studentDetails?.name}
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      {booking.studentDetails?.phone} · {booking.studentDetails?.college || 'Student'}
                    </span>
                  </td>
                  <td
                    data-label="Room & Bed"
                    className="py-3.5 px-3 font-medium text-slate-800 text-xs"
                  >
                    Room {booking.roomId?.roomNumber || 'N/A'} ({booking.roomId?.roomType})
                    {booking.bedNumbers?.length
                      ? ` · Beds ${booking.bedNumbers.join(', ')}`
                      : booking.bedNumber
                      ? ` · Bed ${booking.bedNumber}`
                      : ''}
                  </td>
                  <td data-label="Stay Dates" className="py-3.5 px-3 text-xs text-slate-600">
                    {dayjs(booking.checkInDate).format('DD MMM')} –{' '}
                    {dayjs(booking.checkOutDate).format('DD MMM YYYY')} ({booking.totalDays}d)
                  </td>
                  <td data-label="Total Rent" className="py-3.5 px-3 font-bold text-slate-900">
                    ₹{booking.totalAmount.toLocaleString()}
                    <span className="block text-[10px] text-slate-400 font-normal">
                      {booking.paymentStatus === 'Paid' ? '● Paid' : '○ Unpaid'}
                    </span>
                  </td>
                  <td data-label="Status" className="py-3.5 px-3">
                    {getBookingStatusTag(booking.status)}
                  </td>
                  <td
                    data-label="Actions"
                    className="py-3.5 px-3 text-right space-x-1.5 whitespace-nowrap"
                  >
                    <Button
                      size="small"
                      icon={<Eye className="w-3.5 h-3.5" />}
                      onClick={() => onViewBooking(booking)}
                      title="View Student & Stay Details"
                      className="rounded-lg"
                    />

                    {!readOnly && booking.status === 'Pending' && (
                      <>
                        <Button
                          size="small"
                          type="primary"
                          onClick={() => onUpdateStatus(booking._id, 'Approved')}
                          className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-bold"
                        >
                          Approve
                        </Button>
                        <Button
                          size="small"
                          danger
                          onClick={() => onRejectBooking(booking._id)}
                          className="rounded-lg text-xs font-bold"
                        >
                          Reject
                        </Button>
                      </>
                    )}

                    {!readOnly &&
                      booking.status === 'Confirmed' &&
                      booking.paymentStatus === 'Paid' && (
                      booking.checkInActual ? (
                        <Button
                          size="small"
                          disabled={!booking.checkOutDate || dayjs().isBefore(dayjs(booking.checkOutDate), 'day')}
                          title={!booking.checkOutDate || dayjs().isBefore(dayjs(booking.checkOutDate), 'day')
                            ? `Check-out starts on ${dayjs(booking.checkOutDate).format('DD MMM YYYY')}`
                            : 'Check-out'}
                          onClick={() => onUpdateStatus(booking._id, 'Completed')}
                          className="rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border-emerald-200"
                        >
                          Check-Out
                        </Button>
                      ) : (
                        <Button
                          size="small"
                          disabled={!booking.checkInDate || dayjs().isBefore(dayjs(booking.checkInDate), 'day')}
                          title={!booking.checkInDate || dayjs().isBefore(dayjs(booking.checkInDate), 'day')
                            ? `Check-in starts on ${booking.checkInDate ? dayjs(booking.checkInDate).format('DD MMM YYYY') : ''}`
                            : 'Check-in'}
                          onClick={() => onUpdateStatus(booking._id, 'CheckedIn')}
                          className="rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border-indigo-200"
                        >
                          Check-In
                        </Button>
                      )
                    )}

                    {!readOnly && booking.status === 'CheckedIn' && (
                      <div className="flex gap-1">
                        <Button
                          size="small"
                          onClick={() => onUpdateStatus(booking._id, 'InProgress')}
                          className="rounded-lg text-xs font-semibold"
                        >
                          Start Stay
                        </Button>
                        <Button
                          size="small"
                          disabled={!booking.checkOutDate || dayjs().isBefore(dayjs(booking.checkOutDate), 'day')}
                          onClick={() => onUpdateStatus(booking._id, 'CheckedOut')}
                          className="rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border-emerald-200"
                        >
                          Check-Out
                        </Button>
                      </div>
                    )}
                    {!readOnly && booking.status === 'InProgress' && (
                      <Button
                        size="small"
                        disabled={!booking.checkOutDate || dayjs().isBefore(dayjs(booking.checkOutDate), 'day')}
                        onClick={() => onUpdateStatus(booking._id, 'CheckedOut')}
                        className="rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border-emerald-200"
                      >
                        Check-Out
                      </Button>
                    )}
                    {!readOnly && booking.status === 'CheckedOut' && (
                      <Button
                        size="small"
                        onClick={() => onUpdateStatus(booking._id, 'Completed')}
                        className="rounded-lg text-xs font-semibold"
                      >
                        Complete
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <TablePagination
          currentPage={page}
          total={bookings.length}
          itemLabel="bookings"
          onChange={onPageChange}
        />
      </>
    )}
  </div>
);
