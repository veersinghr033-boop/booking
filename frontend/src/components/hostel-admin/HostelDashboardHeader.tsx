import React from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button } from 'antd';
import { ExternalLink, MapPin, Plus, RefreshCw } from 'lucide-react';
import { Hostel } from '../../types';

interface HostelDashboardHeaderProps {
  hostel: Hostel;
  managerName?: string;
  refreshing: boolean;
  onRefresh: () => void;
  onEditHostel: () => void;
  onAddRoom: () => void;
}

export const HostelDashboardHeader: React.FC<HostelDashboardHeaderProps> = ({
  hostel,
  managerName,
  refreshing,
  onRefresh,
  onEditHostel,
  onAddRoom,
}) => {
  const coverImage =
    hostel.images?.[0] ||
    'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=600&q=80';

  return (
    <>
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 border border-slate-800">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5 min-w-0 flex-1">
          <img
            src={coverImage}
            alt={hostel.name}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-white/20 shrink-0 shadow-md"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold uppercase tracking-wider">
                Hostel Admin Portal
              </span>
              {hostel.status === 'approved' ? (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                  ● Live on Platform
                </span>
              ) : hostel.status === 'rejected' ? (
                <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-xs font-bold">
                  ● Rejected by Admin
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold">
                  ● Pending Super Admin Approval
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black break-words">{hostel.name}</h1>
            <p className="text-slate-300 text-xs sm:text-sm mt-1 flex flex-wrap items-center gap-x-2">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-indigo-400" />
                {hostel.address}, {hostel.city}
              </span>
              <span className="text-slate-500">·</span>
              <span>Managed by {managerName}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto shrink-0">
          <Button
            icon={<RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />}
            onClick={onRefresh}
            className="rounded-xl font-semibold bg-slate-800 text-slate-200 hover:text-white border-slate-700"
          >
            Refresh
          </Button>
          {hostel.status === 'approved' && (
            <Link to={`/hostels/${hostel._id}`}>
              <Button
                icon={<ExternalLink className="w-4 h-4" />}
                className="rounded-xl font-semibold bg-slate-800 text-slate-200 hover:text-white border-slate-700"
              >
                Public Page
              </Button>
            </Link>
          )}
          {hostel.status !== 'rejected' && (
            <>
              <Button
                onClick={onEditHostel}
                className="rounded-xl font-bold bg-slate-800 text-slate-200 hover:text-white border-slate-700 hover:border-slate-500"
              >
                Edit Profile & Rules
              </Button>
              <Button
                type="primary"
                icon={<Plus className="w-4 h-4" />}
                onClick={onAddRoom}
                className="rounded-xl font-bold bg-indigo-600 hover:bg-indigo-700 shadow-md"
              >
                Add Room
              </Button>
            </>
          )}
        </div>
      </div>

      {hostel.status === 'rejected' && (
        <Alert
          type="error"
          showIcon
          message="Hostel registration was declined"
          description={
            hostel.rejectionReason ||
              'Contact platform support for further assistance.'
          }
          className="rounded-2xl"
        />
      )}
    </>
  );
};
