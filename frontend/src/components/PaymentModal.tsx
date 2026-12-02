import React, { useState } from 'react';
import { Modal, Button, Radio, Divider, message, Spin } from 'antd';
import { Booking } from '../types';
import { paymentApi } from '../services/api';
import { CreditCard, QrCode, Building, CheckCircle2, ShieldCheck, ArrowRight } from 'lucide-react';
import { loadRazorpayCheckout } from '../utils/loadRazorpayCheckout';

interface PaymentModalProps {
  open: boolean;
  booking: Booking | null;
  onClose: () => void;
  onPaymentSuccess: (payment: any) => void;
}

declare global {
  interface Window {
    Razorpay: any;
  }
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  open,
  booking,
  onClose,
  onPaymentSuccess,
}) => {
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking'>('upi');
  const [processing, setProcessing] = useState<boolean>(false);

  if (!booking) return null;

  const handlePayNow = async () => {
    try {
      setProcessing(true);

      // 1. Create order on backend
      const orderRes = await paymentApi.createOrder(booking._id);
      if (!orderRes.data.success) {
        throw new Error(orderRes.data.message || 'Failed to initialize payment');
      }

      const { order, keyId, hostelName, bookingCode } = orderRes.data;

      const isLiveRazorpay = keyId && !keyId.includes('sample') && !order.mockMode;

      if (isLiveRazorpay) {
        await loadRazorpayCheckout();

        const options = {
          key: keyId,
          amount: order.amount,
          currency: 'INR',
          name: 'HostelHub Living',
          description: `Booking #${bookingCode} at ${hostelName}`,
          image: 'https://api.iconify.design/lucide:building-2.svg?color=%234f46e5',
          order_id: order.id,
          handler: async (response: any) => {
            try {
              const verifyRes = await paymentApi.verifyPayment({
                bookingId: booking._id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                paymentMethod: 'Razorpay Online Gateway',
              });

              if (verifyRes.data.success) {
                message.success('Payment verified & captured successfully!');
                onPaymentSuccess(verifyRes.data.payment);
                onClose();
              }
            } catch (err: any) {
              message.error('Payment signature verification failed');
            }
          },
          prefill: {
            name: booking.studentDetails.name,
            email: booking.studentDetails.email,
            contact: booking.studentDetails.phone,
          },
          theme: {
            color: '#4f46e5',
          },
        };

        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', (response: any) => {
          message.error(`Payment failed: ${response.error.description}`);
          setProcessing(false);
        });
        rzp.open();
        setProcessing(false);
      } else {
        // Fallback / Instant Test Mode simulation for smooth local review
        setTimeout(async () => {
          try {
            const methodLabel =
              paymentMethod === 'upi'
                ? 'Razorpay UPI (GooglePay / PhonePe)'
                : paymentMethod === 'card'
                ? 'Razorpay Credit/Debit Card'
                : 'Razorpay NetBanking';

            const verifyRes = await paymentApi.verifyPayment({
              bookingId: booking._id,
              razorpay_order_id: order.id,
              razorpay_payment_id: `pay_mock_${Date.now()}`,
              razorpay_signature: 'mock_verified_signature',
              paymentMethod: methodLabel,
            });

            if (verifyRes.data.success) {
              message.success('Payment simulated & verified successfully!');
              onPaymentSuccess(verifyRes.data.payment);
              onClose();
            }
          } catch (err: any) {
            message.error(err.response?.data?.message || 'Payment simulation failed');
          } finally {
            setProcessing(false);
          }
        }, 1200);
      }
    } catch (err: any) {
      setProcessing(false);
      message.error(err.response?.data?.message || err.message || 'Payment error occurred');
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={520}
      centered
      className="rounded-2xl"
    >
      <div className="pt-2">
        {/* Header */}
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Razorpay Payment Checkout</h3>
            <p className="text-xs text-slate-500">Booking ID: {booking.bookingId}</p>
          </div>
        </div>

        {/* Amount to pay */}
        <div className="py-5 text-center bg-gradient-to-br from-indigo-50 to-violet-50 my-4 rounded-2xl border border-indigo-100/80">
          <span className="text-xs uppercase tracking-wider font-bold text-indigo-600">
            Total Payable Amount
          </span>
          <div className="text-3xl font-black text-slate-900 mt-1">
            ₹{booking.totalAmount.toLocaleString()}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {booking.totalDays} Days · {booking.hostelId?.name || 'Hostel'}
          </p>
        </div>

        {/* Payment Methods */}
        <div className="space-y-3 mb-6">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            Choose Payment Method
          </label>

          <div
            onClick={() => setPaymentMethod('upi')}
            className={`p-3.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
              paymentMethod === 'upi'
                ? 'border-indigo-600 bg-indigo-50/40 text-indigo-900 font-semibold shadow-sm'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <QrCode className="w-5 h-5 text-indigo-600" />
              <div>
                <p className="text-sm">UPI Instant Transfer</p>
                <p className="text-[11px] text-slate-500">Google Pay, PhonePe, Paytm, BHIM</p>
              </div>
            </div>
            <input type="radio" checked={paymentMethod === 'upi'} readOnly />
          </div>

          <div
            onClick={() => setPaymentMethod('card')}
            className={`p-3.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
              paymentMethod === 'card'
                ? 'border-indigo-600 bg-indigo-50/40 text-indigo-900 font-semibold shadow-sm'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <CreditCard className="w-5 h-5 text-indigo-600" />
              <div>
                <p className="text-sm">Debit / Credit Card</p>
                <p className="text-[11px] text-slate-500">Visa, Mastercard, RuPay</p>
              </div>
            </div>
            <input type="radio" checked={paymentMethod === 'card'} readOnly />
          </div>

          <div
            onClick={() => setPaymentMethod('netbanking')}
            className={`p-3.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
              paymentMethod === 'netbanking'
                ? 'border-indigo-600 bg-indigo-50/40 text-indigo-900 font-semibold shadow-sm'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <Building className="w-5 h-5 text-indigo-600" />
              <div>
                <p className="text-sm">Net Banking</p>
                <p className="text-[11px] text-slate-500">HDFC, SBI, ICICI, Axis & All Banks</p>
              </div>
            </div>
            <input type="radio" checked={paymentMethod === 'netbanking'} readOnly />
          </div>
        </div>

        {/* Security badge */}
        <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400 mb-5">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>256-bit SSL encrypted secure Razorpay payment</span>
        </div>

        {/* Action Button */}
        <Button
          type="primary"
          size="large"
          block
          loading={processing}
          onClick={handlePayNow}
          className="rounded-xl bg-indigo-600 hover:bg-indigo-700 font-bold h-12 text-base shadow-lg shadow-indigo-100"
        >
          {processing ? 'Authorizing Payment...' : `Pay ₹${booking.totalAmount.toLocaleString()} Now`}
        </Button>
      </div>
    </Modal>
  );
};
