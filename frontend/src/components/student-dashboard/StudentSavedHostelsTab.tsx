import React from 'react';
import { Button, Empty, Spin } from 'antd';
import { Heart, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { WishlistItem } from '../../types';

interface StudentSavedHostelsTabProps {
  items: WishlistItem[];
  loading: boolean;
  busyIds: Set<string>;
  onRemove: (hostelId: string) => void;
}

export const StudentSavedHostelsTab: React.FC<StudentSavedHostelsTabProps> = ({
  items,
  loading,
  busyIds,
  onRemove,
}) => {
  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spin />
      </div>
    );
  }

  if (items.length === 0) {
    return <Empty description="You have not saved any hostels yet" className="py-12" />;
  }

  return (
    <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-2">
      {items.map((item) => {
        const hostel = item.hostel;
        const available = item.available && hostel?.status === 'approved';
        const coverImage = hostel?.images?.[0];

        return (
          <article
            key={item.hostelId}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white sm:flex"
          >
            {coverImage ? (
              <img
                src={coverImage}
                alt={hostel?.name || 'Saved hostel'}
                className="h-40 w-full object-cover sm:h-auto sm:w-36"
                loading="lazy"
              />
            ) : (
              <div className="flex h-32 w-full items-center justify-center bg-slate-100 text-slate-400 sm:h-auto sm:w-36">
                <Heart className="h-7 w-7" />
              </div>
            )}
            <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-4">
              <div>
                <h3 className="break-words text-sm font-bold text-slate-900">
                  {hostel?.name || 'Saved hostel listing'}
                </h3>
                {hostel && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                    {hostel.city}, {hostel.state}
                  </p>
                )}
                {hostel && (
                  <p className="mt-2 text-xs text-slate-600">
                    Current price from{' '}
                    <strong className="text-indigo-600">
                      ₹{hostel.startingPrice.toLocaleString()}/mo
                    </strong>
                  </p>
                )}
                {!available && (
                  <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-2 text-xs font-semibold text-amber-800">
                    This hostel is no longer available for booking.
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {available && hostel && (
                  <Link
                    to={`/hostels/${hostel._id}`}
                    className="inline-flex items-center rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                  >
                    View hostel
                  </Link>
                )}
                <Button
                  size="small"
                  disabled={busyIds.has(item.hostelId)}
                  onClick={() => onRemove(item.hostelId)}
                  className="rounded-xl text-xs font-semibold"
                >
                  Remove
                </Button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
};
