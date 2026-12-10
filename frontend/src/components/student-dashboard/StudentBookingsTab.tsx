import React from 'react';
import { Button, Empty } from 'antd';
import { Booking } from '../../types';
import { StudentBookingCard } from './StudentBookingCard';

interface StudentBookingsTabProps {
  bookings: Booking[];
  onPay: (booking: Booking) => void;
  onOpenReceipt: (bookingId: string) => void;
  onReview: (hostel: { id: string; name: string }) => void;
  onCancel: (bookingId: string) => void;
  onRefresh: () => void;
}

export const StudentBookingsTab: React.FC<StudentBookingsTabProps> = ({
  bookings,
  onPay,
  onOpenReceipt,
  onReview,
  onCancel,
  onRefresh,
}) => (
  <div className="space-y-4 pt-2">
    {bookings.length === 0 ? (
      <div className="text-center py-12">
        <Empty description="You have not made any bookings yet" />
        <Button
          type="primary"
          onClick={() => (window.location.href = '/hostels')}
          className="rounded-xl bg-indigo-600 mt-4"
        >
          Browse Hostels Now
        </Button>
      </div>
    ) : (
      bookings.map((booking) => (
        <StudentBookingCard
          key={booking._id}
          booking={booking}
          onPay={onPay}
          onOpenReceipt={onOpenReceipt}
          onReview={onReview}
          onCancel={onCancel}
          onRefresh={onRefresh}
        />
      ))
    )}
  </div>
);
