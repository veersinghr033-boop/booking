import React from 'react';
import { Button, Empty, Input, Tag } from 'antd';
import { FileText, Search } from 'lucide-react';
import dayjs from 'dayjs';
import { Payment } from '../../types';
import { TABLE_PAGE_SIZE, TablePagination } from '../TablePagination';

interface PaymentsTabProps {
  payments: Payment[];
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
  page: number;
  onPageChange: (page: number) => void;
  onOpenReceipt: (paymentId: string) => void;
}

const paymentStatusFilters = ['all', 'Paid', 'Pending', 'Failed'];

export const PaymentsTab: React.FC<PaymentsTabProps> = ({
  payments,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  page,
  onPageChange,
  onOpenReceipt,
}) => (
  <div className="space-y-4 pt-2">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <Input
        prefix={<Search className="w-4 h-4 text-slate-400" />}
        placeholder="Search receipt, transaction ID, student, hostel..."
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        allowClear
        className="sm:max-w-xs rounded-xl"
      />
      <div className="flex flex-wrap items-center gap-1.5">
        {paymentStatusFilters.map((status) => (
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
            {status === 'all' ? 'All' : status}
          </button>
        ))}
      </div>
    </div>

    {payments.length === 0 ? (
      <Empty description="No payment records found" className="py-12" />
    ) : (
      <>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="responsive-data-table w-full min-w-[1100px] table-fixed text-left text-sm">
            <thead className="bg-slate-50">
              <tr className="border-b border-slate-200 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                <th className="w-[18%] py-3 px-3">Receipt / Txn ID</th>
                <th className="w-[16%] py-3 px-3">Student</th>
                <th className="w-[18%] py-3 px-3">Hostel</th>
                <th className="w-[15%] py-3 px-3">Method</th>
                <th className="w-[13%] py-3 px-3">Paid Date</th>
                <th className="w-[10%] py-3 px-3">Amount</th>
                <th className="w-[10%] py-3 px-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments
                .slice((page - 1) * TABLE_PAGE_SIZE, page * TABLE_PAGE_SIZE)
                .map((payment) => {
                  const hostelName =
                    typeof payment.hostelId === 'object' && payment.hostelId
                      ? payment.hostelId.name
                      : 'Hostel';
                  const studentName =
                    typeof payment.studentId === 'object' && payment.studentId
                      ? payment.studentId.name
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
                      <td data-label="Hostel" className="py-3.5 px-3 text-slate-700 text-xs">
                        {hostelName}
                      </td>
                      <td data-label="Method" className="py-3.5 px-3 text-slate-600 text-xs">
                        {payment.paymentMethod}
                      </td>
                      <td data-label="Paid Date" className="py-3.5 px-3 text-slate-600 text-xs">
                        {payment.paidAt ? dayjs(payment.paidAt).format('DD MMM YYYY') : 'Pending'}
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
);
