import React from 'react';
import { Button, Empty, Input, Tag } from 'antd';
import { FileText, Search } from 'lucide-react';
import dayjs from 'dayjs';
import { Payment } from '../../types';
import { AdminAnalyticsSection, BookingBreakdown, RevenuePoint } from '../AdminAnalyticsSection';
import { TABLE_PAGE_SIZE, TablePagination } from '../TablePagination';

interface PaymentsTabProps {
  revenueChart: RevenuePoint[];
  bookings: BookingBreakdown;
  totalRevenue: number;
  payments: Payment[];
  paymentSearch: string;
  onPaymentSearchChange: (value: string) => void;
  page: number;
  onPageChange: (page: number) => void;
  onOpenReceipt: (paymentId: string) => void;
}

export const PaymentsTab: React.FC<PaymentsTabProps> = ({
  revenueChart,
  bookings,
  totalRevenue,
  payments,
  paymentSearch,
  onPaymentSearchChange,
  page,
  onPageChange,
  onOpenReceipt,
}) => (
  <div className="space-y-6 pt-2">
    <AdminAnalyticsSection
      revenueChart={revenueChart}
      bookings={bookings}
      totalRevenue={totalRevenue}
      title="Hostel Revenue Report"
    />

    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h3 className="text-base font-bold text-slate-900">Payment Ledger</h3>
        <Input
          prefix={<Search className="w-4 h-4 text-slate-400" />}
          placeholder="Search receipt, transaction ID, or student..."
          value={paymentSearch}
          onChange={(event) => onPaymentSearchChange(event.target.value)}
          allowClear
          className="sm:max-w-xs rounded-xl"
        />
      </div>

      {payments.length === 0 ? (
        <Empty description="No payment transactions recorded yet" className="py-10" />
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="responsive-data-table w-full min-w-[1000px] table-fixed text-left text-sm">
              <thead className="bg-slate-50">
                <tr className="border-b border-slate-200 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                  <th className="w-[20%] py-3 px-3">Receipt / Txn ID</th>
                  <th className="w-[18%] py-3 px-3">Student</th>
                  <th className="w-[20%] py-3 px-3">Payment Method</th>
                  <th className="w-[16%] py-3 px-3">Date</th>
                  <th className="w-[13%] py-3 px-3">Amount</th>
                  <th className="w-[13%] py-3 px-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments
                  .slice((page - 1) * TABLE_PAGE_SIZE, page * TABLE_PAGE_SIZE)
                  .map((payment) => {
                    const studentName =
                      typeof payment.studentId === 'object'
                        ? payment.studentId?.name || 'Student'
                        : 'Student';

                    return (
                      <tr
                        key={payment._id}
                        className="align-middle transition-colors hover:bg-indigo-50/40"
                      >
                        <td
                          data-label="Receipt / Txn ID"
                          className="py-3.5 px-3 font-mono text-xs font-bold text-slate-800"
                        >
                          {payment.receiptNumber}
                          <span className="block text-[10px] text-slate-400 font-normal">
                            {payment.transactionId}
                          </span>
                        </td>
                        <td
                          data-label="Student"
                          className="py-3.5 px-3 font-semibold text-slate-900 text-xs"
                        >
                          {studentName}
                        </td>
                        <td data-label="Payment Method" className="py-3.5 px-3 text-slate-600 text-xs">
                          {payment.paymentMethod}
                        </td>
                        <td data-label="Date" className="py-3.5 px-3 text-slate-600 text-xs">
                          {payment.paidAt
                            ? dayjs(payment.paidAt).format('DD MMM YYYY, hh:mm A')
                            : 'Pending'}
                        </td>
                        <td data-label="Amount" className="py-3.5 px-3">
                          <span className="font-bold text-slate-900 block">
                            ₹{payment.amount.toLocaleString()}
                          </span>
                          <Tag
                            color={payment.status === 'Paid' ? 'green' : 'orange'}
                            className="m-0 text-[10px] font-bold"
                          >
                            {payment.status.toUpperCase()}
                          </Tag>
                        </td>
                        <td data-label="Receipt" className="py-3.5 px-3 text-right">
                          <Button
                            size="small"
                            icon={<FileText className="w-3.5 h-3.5" />}
                            onClick={() => onOpenReceipt(payment._id)}
                            className="rounded-lg text-xs font-semibold"
                          >
                            Receipt
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
          <TablePagination
            currentPage={page}
            total={payments.length}
            itemLabel="payments"
            onChange={onPageChange}
          />
        </>
      )}
    </div>
  </div>
);
