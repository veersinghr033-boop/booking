import React from 'react';
import { Button, Empty, Tag } from 'antd';
import dayjs from 'dayjs';
import { Payment } from '../../types';
import { TABLE_PAGE_SIZE, TablePagination } from '../TablePagination';

interface StudentPaymentHistoryTabProps {
  payments: Payment[];
  page: number;
  onPageChange: (page: number) => void;
  onOpenReceipt: (paymentId: string) => void;
}

export const StudentPaymentHistoryTab: React.FC<StudentPaymentHistoryTabProps> = ({
  payments,
  page,
  onPageChange,
  onOpenReceipt,
}) => (
  <div className="space-y-3 pt-2">
    {payments.length === 0 ? (
      <Empty description="No transaction history found" className="py-12" />
    ) : (
      <>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="responsive-data-table w-full min-w-[1100px] table-fixed text-left text-sm">
            <thead className="bg-slate-50">
              <tr className="border-b border-slate-200 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                <th className="w-[18%] py-3 px-3">Receipt / Txn ID</th>
                <th className="w-[16%] py-3 px-3">Hostel</th>
                <th className="w-[14%] py-3 px-3">Payment Method</th>
                <th className="w-[18%] py-3 px-3">Date</th>
                <th className="w-[11%] py-3 px-3">Amount</th>
                <th className="w-[11%] py-3 px-3">Status</th>
                <th className="w-[12%] py-3 px-3 text-right">Action</th>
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

                  return (
                    <tr
                      key={payment._id}
                      className="align-middle transition-colors hover:bg-indigo-50/40"
                    >
                      <td
                        data-label="Receipt / Txn ID"
                        className="py-4 px-3 font-mono font-bold text-slate-800"
                      >
                        {payment.receiptNumber}
                        <span className="block text-[10px] text-slate-400 font-normal">
                          {payment.transactionId}
                        </span>
                      </td>
                      <td data-label="Hostel" className="py-4 px-3 font-medium text-slate-800">
                        {hostelName}
                      </td>
                      <td data-label="Payment Method" className="py-4 px-3 text-slate-600">
                        {payment.paymentMethod}
                      </td>
                      <td data-label="Date" className="py-4 px-3 text-slate-600">
                        {payment.paidAt
                          ? dayjs(payment.paidAt).format('DD MMM YYYY, hh:mm A')
                          : 'Pending'}
                      </td>
                      <td data-label="Amount" className="py-4 px-3 font-bold text-slate-900">
                        ₹{payment.amount.toLocaleString()}
                      </td>
                      <td data-label="Status" className="py-4 px-3">
                        <Tag color={payment.status === 'Paid' ? 'green' : 'orange'}>
                          {payment.status.toUpperCase()}
                        </Tag>
                      </td>
                      <td data-label="Action" className="py-4 px-3 text-right">
                        <Button
                          size="small"
                          onClick={() => onOpenReceipt(payment._id)}
                          className="rounded-lg text-xs font-semibold"
                        >
                          View Receipt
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
