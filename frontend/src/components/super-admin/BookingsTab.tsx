import React from 'react';
import { Empty, Input, Select, Tag } from 'antd';
import { Search } from 'lucide-react';
import dayjs from 'dayjs';
import { Booking } from '../../types';
import { getBookingStatusTag } from '../../utils/statusTags';
import { TABLE_PAGE_SIZE, TablePagination } from '../TablePagination';

interface BookingsTabProps {
  bookings: Booking[];
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
  page: number;
  onPageChange: (page: number) => void;
}

export const BookingsTab: React.FC<BookingsTabProps> = ({
  bookings,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  page,
  onPageChange,
}) => (
  <div className="space-y-4 pt-2">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <Input
        prefix={<Search className="w-4 h-4 text-slate-400" />}
        placeholder="Search booking ID, student, or hostel..."
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        allowClear
        className="sm:max-w-xs rounded-xl"
      />
      <Select
        value={statusFilter}
        onChange={onStatusFilterChange}
        className="w-full sm:w-48"
        options={[
          { value: 'all', label: 'All Statuses' },
          { value: 'Pending', label: 'Pending Approval' },
          { value: 'Approved', label: 'Awaiting Payment' },
          { value: 'Confirmed', label: 'Confirmed' },
          { value: 'CheckedIn', label: 'Checked In' },
          { value: 'InProgress', label: 'In Progress' },
          { value: 'CheckedOut', label: 'Checked Out' },
          { value: 'Completed', label: 'Completed' },
          { value: 'Cancelled', label: 'Cancelled' },
          { value: 'NoShow', label: 'No Show' },
          { value: 'Expired', label: 'Expired' },
          { value: 'Rejected', label: 'Rejected' },
        ]}
      />
    </div>

    {bookings.length === 0 ? (
      <Empty description="No bookings found" className="py-12" />
    ) : (
      <>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="responsive-data-table w-full min-w-[1200px] table-fixed text-left text-sm">
            <thead className="bg-slate-50">
              <tr className="border-b border-slate-200 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                <th className="w-[12%] py-3 px-3">Booking ID</th>
                <th className="w-[16%] py-3 px-3">Hostel</th>
                <th className="w-[16%] py-3 px-3">Student</th>
                <th className="w-[16%] py-3 px-3">Stay Dates</th>
                <th className="w-[10%] py-3 px-3">Amount</th>
                <th className="w-[11%] py-3 px-3">Status</th>
                <th className="w-[9%] py-3 px-3">Payment</th>
                <th className="w-[10%] py-3 px-3">Refund</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings
                .slice((page - 1) * TABLE_PAGE_SIZE, page * TABLE_PAGE_SIZE)
                .map((booking) => (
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
                    <td
                      data-label="Hostel"
                      className="py-3.5 px-3 font-semibold text-slate-800 text-xs"
                    >
                      {booking.hostelId?.name}
                    </td>
                    <td data-label="Student" className="py-3.5 px-3 text-xs">
                      <span className="font-bold text-slate-900 block">
                        {booking.studentDetails?.name}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {booking.studentDetails?.phone}
                      </span>
                    </td>
                    <td data-label="Stay Dates" className="py-3.5 px-3 text-slate-600 text-xs">
                      {dayjs(booking.checkInDate).format('DD MMM')} –{' '}
                      {dayjs(booking.checkOutDate).format('DD MMM YYYY')}
                    </td>
                    <td data-label="Amount" className="py-3.5 px-3 font-bold text-slate-900">
                      ₹{booking.totalAmount.toLocaleString()}
                    </td>
                    <td data-label="Status" className="py-3.5 px-3">
                      {getBookingStatusTag(booking.status)}
                    </td>
                    <td data-label="Payment" className="py-3.5 px-3">
                      <Tag
                        color={booking.paymentStatus === 'Paid' ? 'green' : 'orange'}
                        className="font-bold m-0"
                      >
                        {booking.paymentStatus.toUpperCase()}
                      </Tag>
                    </td>
                    <td data-label="Refund" className="py-3.5 px-3">
                      {booking.refundStatus === 'NotRequired' ? (
                        <span className="text-xs text-slate-400">—</span>
                      ) : (
                        <Tag
                          color={booking.refundStatus === 'Failed' ? 'error' : 'purple'}
                          className="font-bold m-0"
                        >
                          {booking.refundStatus.toUpperCase()}
                          {booking.refundAmount !== undefined &&
                            ` · ₹${booking.refundAmount.toLocaleString()}`}
                        </Tag>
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
