import React, { useEffect } from 'react';
import { Modal, Button, Tag } from 'antd';
import { Building2, Printer, ShieldCheck } from 'lucide-react';
import dayjs from 'dayjs';

interface ReceiptModalProps {
  open: boolean;
  receiptData: any;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  open,
  receiptData,
  onClose,
}) => {
  useEffect(() => {
    if (!open || !receiptData) return;

    const closeAfterPrint = () => onClose();
    window.addEventListener('afterprint', closeAfterPrint);
    return () => window.removeEventListener('afterprint', closeAfterPrint);
  }, [open, receiptData, onClose]);

  if (!receiptData) return null;

  const handlePrint = () => {
    window.print();
  };

  const booking = receiptData.bookingId || {};
  const hostel = receiptData.hostelId || {};
  const student = receiptData.studentId || {};

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={640}
      centered
      className="receipt-modal"
      wrapClassName="receipt-modal-wrap"
    >
      <div id="printable-receipt" className="p-4 sm:p-6 bg-white">
        
        {/* Receipt Header */}
        <div className="flex items-start justify-between border-b border-slate-200 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">HostelHub</h2>
              <p className="text-xs text-slate-500 font-medium">Official Digital Payment Receipt</p>
            </div>
          </div>
          <div className="text-right">
            <Tag color="success" className="font-bold text-xs uppercase px-2.5 py-0.5">
              PAID IN FULL
            </Tag>
            <p className="text-xs text-slate-400 mt-1 font-mono">
              {receiptData.receiptNumber || 'RCP-2026-0000'}
            </p>
          </div>
        </div>

        {/* Transaction Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 text-xs border-b border-slate-100">
          <div>
            <span className="text-slate-400 block font-medium">Receipt No.</span>
            <span className="font-bold text-slate-800">{receiptData.receiptNumber}</span>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">Transaction ID</span>
            <span className="font-bold text-slate-800 font-mono">{receiptData.transactionId}</span>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">Payment Date</span>
            <span className="font-bold text-slate-800">
              {receiptData.paidAt ? dayjs(receiptData.paidAt).format('DD MMM YYYY, hh:mm A') : 'N/A'}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">Payment Channel</span>
            <span className="font-bold text-slate-800">{receiptData.paymentMethod}</span>
          </div>
        </div>

        {/* Resident & Hostel Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-5 border-b border-slate-100 text-xs">
          <div>
            <span className="text-indigo-600 font-bold uppercase tracking-wider block mb-1">
              Billed To (Resident)
            </span>
            <p className="font-bold text-slate-900 text-sm">
              {booking.studentDetails?.name || student.name}
            </p>
            <p className="text-slate-600">{booking.studentDetails?.email || student.email}</p>
            <p className="text-slate-600">{booking.studentDetails?.phone || student.phone}</p>
            {booking.studentDetails?.college && (
              <p className="text-slate-500 mt-1">College: {booking.studentDetails.college}</p>
            )}
          </div>

          <div>
            <span className="text-indigo-600 font-bold uppercase tracking-wider block mb-1">
              Hostel Property Details
            </span>
            <p className="font-bold text-slate-900 text-sm">{hostel.name}</p>
            <p className="text-slate-600">{hostel.address}</p>
            <p className="text-slate-600">{hostel.city}, {hostel.state} - {hostel.pincode}</p>
            <p className="text-slate-500 mt-1">Phone: {hostel.contactPhone || 'Available on check-in'}</p>
          </div>
        </div>

        {/* Booking Details Table */}
        <div className="py-5 border-b border-slate-200">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="pb-2">Description</th>
                <th className="pb-2">Stay Dates</th>
                <th className="pb-2 text-center">Duration</th>
                <th className="pb-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-3 font-semibold text-slate-800">
                  Room Accommodation {booking.roomId?.roomNumber ? `(Room ${booking.roomId.roomNumber})` : ''}
                  {booking.bedNumbers?.length
                    ? ` · Beds ${booking.bedNumbers.join(', ')}`
                    : booking.bedNumber
                    ? ` · Bed ${booking.bedNumber}`
                    : ''}
                  <span className="block text-[11px] text-slate-500 font-normal">
                    Booking #{booking.bookingId}
                  </span>
                </td>
                <td className="py-3 text-slate-600">
                  {booking.checkInDate ? dayjs(booking.checkInDate).format('DD MMM YYYY') : ''} to{' '}
                  {booking.checkOutDate ? dayjs(booking.checkOutDate).format('DD MMM YYYY') : ''}
                </td>
                <td className="py-3 text-center text-slate-600 font-medium">
                  {booking.totalDays} Days
                </td>
                <td className="py-3 text-right font-bold text-slate-900">
                  ₹{receiptData.amount?.toLocaleString()}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Total calculation */}
        <div className="pt-4 pb-6 flex justify-between items-center">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Computer-generated official receipt. No physical signature required.</span>
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-400 block font-medium">Grand Total Paid</span>
            <span className="text-2xl font-black text-indigo-700">
              ₹{receiptData.amount?.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3 print:hidden">
          <Button onClick={onClose} className="rounded-xl">
            Close
          </Button>
          <Button
            type="primary"
            icon={<Printer className="w-4 h-4" />}
            onClick={handlePrint}
            className="rounded-xl bg-indigo-600 hover:bg-indigo-700 font-semibold"
          >
            Print / Save PDF
          </Button>
        </div>

      </div>
    </Modal>
  );
};
