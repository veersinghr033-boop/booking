import React from 'react';
import { Link } from 'react-router-dom';
import { Button, Tag } from 'antd';
import { CheckCircle2, ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import { Hostel } from '../../types';

interface ApprovalsTabProps {
  pendingHostels: Hostel[];
  onHostelStatusChange: (hostelId: string, status: string) => void;
  onRejectHostel: (hostelId: string) => void;
}

export const ApprovalsTab: React.FC<ApprovalsTabProps> = ({
  pendingHostels,
  onHostelStatusChange,
  onRejectHostel,
}) => (
  <div className="space-y-4 pt-2">
    {pendingHostels.length === 0 ? (
      <div className="text-center py-14">
        <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
        <p className="font-bold text-slate-800">All Registration Requests Reviewed</p>
        <p className="text-xs text-slate-500 mt-1">
          There are no pending hostel approvals at this moment.
        </p>
      </div>
    ) : (
      <div className="space-y-4">
        {pendingHostels.map((hostel) => {
          const owner = typeof hostel.adminId === 'object' ? hostel.adminId : null;
          const cover =
            hostel.images?.[0] ||
            'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=600&q=80';

          return (
            <div
              key={hostel._id}
              className="p-4 sm:p-5 rounded-2xl border border-amber-200 bg-amber-50/30 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5"
            >
              <div className="flex flex-col sm:flex-row items-start gap-4 w-full min-w-0 lg:flex-1">
                <img
                  src={cover}
                  alt={hostel.name}
                  className="w-full sm:w-32 h-36 sm:h-24 rounded-xl object-cover border border-amber-200/70 shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Tag color="orange" className="font-bold m-0">
                      PENDING APPROVAL
                    </Tag>
                    <span className="text-xs font-semibold text-slate-600 uppercase">
                      {hostel.genderType} · ₹{hostel.startingPrice.toLocaleString()}/mo
                    </span>
                  </div>
                  <h4 className="text-lg font-bold text-slate-900 break-words">{hostel.name}</h4>
                  <p className="text-xs text-slate-600 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    <span className="break-words">
                      {hostel.address}, {hostel.city}, {hostel.state} - {hostel.pincode}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500 line-clamp-2">{hostel.description}</p>
                  {owner && (
                    <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-600">
                      <span className="font-semibold text-slate-800">Owner: {owner.name}</span>
                      <span className="flex items-center gap-1">
                        <Mail className="w-3 h-3 text-slate-400" /> {owner.email}
                      </span>
                      {owner.phone && (
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3 text-slate-400" /> {owner.phone}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto shrink-0">
                <Link to={`/hostels/${hostel._id}`}>
                  <Button
                    icon={<ExternalLink className="w-3.5 h-3.5" />}
                    className="rounded-xl font-semibold"
                  >
                    Preview
                  </Button>
                </Link>
                <Button
                  type="primary"
                  onClick={() => onHostelStatusChange(hostel._id, 'approved')}
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-700 font-bold"
                >
                  Approve & Publish
                </Button>
                <Button
                  danger
                  onClick={() => onRejectHostel(hostel._id)}
                  className="rounded-xl font-bold"
                >
                  Reject
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    )}
  </div>
);
