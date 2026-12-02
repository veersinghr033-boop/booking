import React from 'react';
import { Button } from 'antd';
import { Plus, RefreshCw, ShieldCheck } from 'lucide-react';

interface SuperAdminHeaderProps {
  refreshing: boolean;
  pendingHostelCount: number;
  onRefresh: () => void;
  onReviewPending: () => void;
  onCreateAdmin: () => void;
}

export const SuperAdminHeader: React.FC<SuperAdminHeaderProps> = ({
  refreshing,
  pendingHostelCount,
  onRefresh,
  onReviewPending,
  onCreateAdmin,
}) => (
  <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 border border-slate-800">
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2 mb-2.5">
        <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5" /> Super Administrator
        </span>
        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Live Sync
        </span>
      </div>
      <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
        Platform Executive Overview
      </h1>
      <p className="text-slate-300 text-xs sm:text-sm mt-1">
        Review registration requests, oversee properties, manage users, and audit platform revenue.
      </p>
    </div>

    <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto shrink-0">
      <Button
        icon={<RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />}
        onClick={onRefresh}
        className="rounded-xl font-semibold bg-slate-800/90 text-slate-200 hover:text-white border-slate-700"
      >
        Refresh
      </Button>
      {pendingHostelCount > 0 && (
        <Button
          onClick={onReviewPending}
          className="rounded-xl font-bold bg-amber-500/20 text-amber-200 border-amber-400/40 hover:bg-amber-500/30"
        >
          Review Pending ({pendingHostelCount})
        </Button>
      )}
      <Button
        type="primary"
        icon={<Plus className="w-4 h-4" />}
        onClick={onCreateAdmin}
        className="rounded-xl font-bold bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-500/20"
      >
        Create Hostel Admin
      </Button>
    </div>
  </div>
);
