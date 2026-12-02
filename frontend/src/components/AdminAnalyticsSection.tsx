import React from 'react';
import { BarChart3, PieChart } from 'lucide-react';

export interface RevenuePoint {
  name: string;
  revenue: number;
  transactions: number;
}

export interface BookingBreakdown {
  total: number;
  pending?: number;
  approved?: number;
  confirmed?: number;
  checkedIn?: number;
  completed?: number;
  cancelled?: number;
}

interface AdminAnalyticsSectionProps {
  revenueChart: RevenuePoint[];
  bookings: BookingBreakdown;
  totalRevenue: number;
  title?: string;
}

export const AdminAnalyticsSection: React.FC<AdminAnalyticsSectionProps> = ({
  revenueChart,
  bookings,
  totalRevenue,
  title = 'Revenue & Booking Analytics',
}) => {
  const maxRevenue = Math.max(1, ...revenueChart.map((d) => d.revenue));
  const totalBookings = Math.max(1, bookings.total || 0);

  const pipelineItems = [
    { label: 'Pending Review', count: bookings.pending || 0, color: 'bg-amber-500', textColor: 'text-amber-700', bgSoft: 'bg-amber-50' },
    { label: 'Awaiting Payment', count: bookings.approved || 0, color: 'bg-sky-500', textColor: 'text-sky-700', bgSoft: 'bg-sky-50' },
    { label: 'Confirmed', count: bookings.confirmed || 0, color: 'bg-emerald-500', textColor: 'text-emerald-700', bgSoft: 'bg-emerald-50' },
    { label: 'Checked In', count: bookings.checkedIn || 0, color: 'bg-indigo-500', textColor: 'text-indigo-700', bgSoft: 'bg-indigo-50' },
    { label: 'Completed', count: bookings.completed || 0, color: 'bg-teal-500', textColor: 'text-teal-700', bgSoft: 'bg-teal-50' },
    { label: 'Cancelled', count: bookings.cancelled || 0, color: 'bg-rose-500', textColor: 'text-rose-700', bgSoft: 'bg-rose-50' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Monthly Revenue Bar Chart */}
      <div className="lg:col-span-7 bg-slate-50/70 rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">{title}</h3>
              <p className="text-[11px] text-slate-500">Monthly settled revenue trend</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Cumulative Settled
            </span>
            <span className="text-lg font-black text-indigo-700">
              ₹{(totalRevenue || 0).toLocaleString()}
            </span>
          </div>
        </div>

        {revenueChart.length === 0 ? (
          <div className="h-44 flex items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white text-xs text-slate-400">
            No settled transactions recorded in the last 6 months yet.
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200/70 p-4 pt-6">
            <div className="flex items-end gap-3 sm:gap-5 h-44">
              {revenueChart.map((item) => {
                const heightPct = Math.max(10, Math.round((item.revenue / maxRevenue) * 100));
                return (
                  <div
                    key={item.name}
                    className="flex-1 min-w-0 flex flex-col items-center justify-end h-full group"
                  >
                    <span className="text-[10px] font-bold text-slate-700 mb-1.5 truncate max-w-full">
                      ₹{item.revenue >= 1000 ? `${(item.revenue / 1000).toFixed(1)}k` : item.revenue}
                    </span>
                    <div className="w-full max-w-[44px] flex-1 flex items-end justify-center">
                      <div
                        className="w-full rounded-t-lg bg-gradient-to-t from-indigo-600 to-violet-500 group-hover:from-indigo-500 group-hover:to-violet-400 transition-all shadow-sm"
                        style={{ height: `${heightPct}%` }}
                        title={`${item.name}: ₹${item.revenue.toLocaleString()} (${item.transactions} txns)`}
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-slate-500 mt-2 truncate max-w-full">
                      {item.name}
                    </span>
                    <span className="text-[9px] text-slate-400">
                      {item.transactions} txn{item.transactions === 1 ? '' : 's'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Booking Lifecycle Breakdown */}
      <div className="lg:col-span-5 bg-slate-50/70 rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <PieChart className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Booking Pipeline</h3>
              <p className="text-[11px] text-slate-500">{bookings.total || 0} total reservations</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/70 p-4 space-y-3">
          {pipelineItems.map((item) => {
            const pct = bookings.total ? Math.round((item.count / totalBookings) * 100) : 0;
            return (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">{item.label}</span>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${item.bgSoft} ${item.textColor}`}>
                      {item.count}
                    </span>
                    <span className="text-[11px] text-slate-400 w-8 text-right font-mono">
                      {pct}%
                    </span>
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${item.color} transition-all duration-500`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
