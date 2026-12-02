import React from 'react';
import { Building, CheckCircle2, Clock, CreditCard } from 'lucide-react';
import { StatCard } from '../StatCard';

export interface StudentDashboardStatsData {
  totalBookings?: number;
  activeBookings?: number;
  completedBookings?: number;
  totalSpent?: number;
}

interface StudentDashboardStatsProps {
  stats: StudentDashboardStatsData | null;
  bookingCount: number;
}

export const StudentDashboardStats: React.FC<StudentDashboardStatsProps> = ({
  stats,
  bookingCount,
}) => (
  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
    <StatCard
      icon={<Building className="w-5 h-5" />}
      label="Total Bookings"
      value={stats?.totalBookings || bookingCount}
      iconClassName="bg-indigo-50 text-indigo-600"
    />
    <StatCard
      icon={<CheckCircle2 className="w-5 h-5" />}
      label="Active / Confirmed"
      value={stats?.activeBookings || 0}
      iconClassName="bg-emerald-50 text-emerald-600"
    />
    <StatCard
      icon={<Clock className="w-5 h-5" />}
      label="Completed Stays"
      value={stats?.completedBookings || 0}
      iconClassName="bg-amber-50 text-amber-600"
    />
    <StatCard
      icon={<CreditCard className="w-5 h-5" />}
      label="Total Paid"
      value={`₹${(stats?.totalSpent || 0).toLocaleString()}`}
      iconClassName="bg-violet-50 text-violet-600"
      valueClassName="text-indigo-700"
    />
  </div>
);
