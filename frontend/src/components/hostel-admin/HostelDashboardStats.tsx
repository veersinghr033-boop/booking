import React from 'react';
import { Bed, Clock, DollarSign, TrendingUp, Users } from 'lucide-react';
import { Booking, Room } from '../../types';
import { StatCard } from '../StatCard';

interface HostelAdminStats {
  rooms?: {
    capacity?: number;
    occupied?: number;
    occupancyRate?: number;
    available?: number;
  };
  revenue?: {
    total?: number;
  };
}

interface HostelDashboardStatsProps {
  rooms: Room[];
  bookings: Booking[];
  stats: HostelAdminStats | null;
  paidPaymentsCount: number;
}

export const HostelDashboardStats: React.FC<HostelDashboardStatsProps> = ({
  rooms,
  bookings,
  stats,
  paidPaymentsCount,
}) => {
  const pendingCount = bookings.filter((booking) => booking.status === 'Pending').length;
  const awaitingPaymentCount = bookings.filter(
    (booking) => booking.status === 'Approved'
  ).length;

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
      <StatCard
        icon={<Bed className="w-5 h-5" />}
        label="Total Rooms"
        value={rooms.length}
        subtitle={`${rooms.filter((room) => room.status === 'available').length} available`}
        iconClassName="bg-indigo-50 text-indigo-600"
      />
      <StatCard
        icon={<Users className="w-5 h-5" />}
        label="Total Beds"
        value={stats?.rooms?.capacity || 0}
        subtitle={`${stats?.rooms?.occupied || 0} occupied now`}
        iconClassName="bg-blue-50 text-blue-600"
      />
      <StatCard
        icon={<TrendingUp className="w-5 h-5" />}
        label="Occupancy Rate"
        value={`${stats?.rooms?.occupancyRate || 0}%`}
        subtitle={`${stats?.rooms?.available || 0} beds free`}
        iconClassName="bg-emerald-50 text-emerald-600"
        valueClassName="text-emerald-600"
      />
      <StatCard
        icon={<Clock className="w-5 h-5" />}
        label="Pending Requests"
        value={pendingCount}
        subtitle={`${awaitingPaymentCount} awaiting payment`}
        iconClassName="bg-amber-50 text-amber-600"
        valueClassName={pendingCount > 0 ? 'text-amber-600' : 'text-slate-800'}
      />
      <StatCard
        icon={<DollarSign className="w-5 h-5" />}
        label="Total Revenue"
        value={`₹${(stats?.revenue?.total || 0).toLocaleString()}`}
        subtitle={`${paidPaymentsCount} paid invoices`}
        iconClassName="bg-violet-50 text-violet-600"
        valueClassName="text-indigo-700"
        className="col-span-2 md:col-span-1"
      />
    </div>
  );
};
