import React from 'react';
import { Building2, Calendar, Clock, DollarSign, Users } from 'lucide-react';
import { Hostel, User, Booking } from '../../types';
import { StatCard } from '../StatCard';
import { BookingBreakdown, RevenuePoint } from '../AdminAnalyticsSection';

export interface SuperAdminStatsData {
  hostels?: {
    total?: number;
    approved?: number;
  };
  users?: {
    total?: number;
    students?: number;
    hostelAdmins?: number;
  };
  bookings?: BookingBreakdown;
  revenue?: {
    total?: number;
    chart?: RevenuePoint[];
  };
}

interface SuperAdminStatsProps {
  stats: SuperAdminStatsData | null;
  hostels: Hostel[];
  pendingHostelCount: number;
  users: User[];
  bookings: Booking[];
  paidTransactionsCount: number;
}

export const SuperAdminStats: React.FC<SuperAdminStatsProps> = ({
  stats,
  hostels,
  pendingHostelCount,
  users,
  bookings,
  paidTransactionsCount,
}) => (
  <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
    <StatCard
      icon={<Building2 className="w-5 h-5" />}
      label="Total Hostels"
      value={stats?.hostels?.total ?? hostels.length}
      subtitle={`${stats?.hostels?.approved ?? 0} live · ${pendingHostelCount} pending`}
      iconClassName="bg-indigo-50 text-indigo-600"
    />
    <StatCard
      icon={<Clock className="w-5 h-5" />}
      label="Pending Approvals"
      value={pendingHostelCount}
      subtitle={pendingHostelCount > 0 ? 'Needs review' : 'All caught up'}
      iconClassName="bg-amber-50 text-amber-600"
      valueClassName={pendingHostelCount > 0 ? 'text-amber-600' : 'text-emerald-600'}
    />
    <StatCard
      icon={<Users className="w-5 h-5" />}
      label="Platform Users"
      value={stats?.users?.total ?? users.length}
      subtitle={`${stats?.users?.students ?? 0} students · ${stats?.users?.hostelAdmins ?? 0} admins`}
      iconClassName="bg-blue-50 text-blue-600"
    />
    <StatCard
      icon={<Calendar className="w-5 h-5" />}
      label="Total Bookings"
      value={stats?.bookings?.total ?? bookings.length}
      subtitle={`${(stats?.bookings?.confirmed ?? 0) + (stats?.bookings?.checkedIn ?? 0)} active stays`}
      iconClassName="bg-emerald-50 text-emerald-600"
    />
    <StatCard
      icon={<DollarSign className="w-5 h-5" />}
      label="Platform Volume"
      value={`₹${(stats?.revenue?.total || 0).toLocaleString()}`}
      subtitle={`${paidTransactionsCount} paid transactions`}
      iconClassName="bg-violet-50 text-violet-600"
      valueClassName="text-indigo-700"
      className="col-span-2 md:col-span-1"
    />
  </div>
);
