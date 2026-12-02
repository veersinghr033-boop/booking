import React from 'react';
import { Room } from '../types';
import { Users, Bed, Check, Sparkles, AlertCircle } from 'lucide-react';
import { Tag, Button } from 'antd';
import dayjs from 'dayjs';
import { getDailyRateForDate } from '../utils/pricing';

interface RoomCardProps {
  room: Room;
  onSelectBooking: (room: Room) => void;
}

export const RoomCard: React.FC<RoomCardProps> = ({ room, onSelectBooking }) => {
  const getRoomTypeTag = (type: string) => {
    switch (type) {
      case 'Single':
        return <Tag color="gold" className="font-semibold text-xs m-0">Single Private</Tag>;
      case 'Double':
        return <Tag color="blue" className="font-semibold text-xs m-0">Double Sharing</Tag>;
      case 'Triple':
        return <Tag color="purple" className="font-semibold text-xs m-0">Triple Sharing</Tag>;
      default:
        return <Tag color="cyan" className="font-semibold text-xs m-0">Dormitory</Tag>;
    }
  };

  const isUnavailable = room.status !== 'available';
  const unavailableLabel =
    room.status === 'occupied' ? 'Fully occupied' : 'Under maintenance';
  const coverImage =
    room.images && room.images.length > 0
      ? room.images[0]
      : 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=600&q=80';

  return (
    <div className="min-w-0 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all flex flex-col md:flex-row gap-5 items-stretch">
      
      {/* Room Image */}
      <div className="w-full md:w-56 h-48 md:h-auto rounded-xl overflow-hidden relative shrink-0 bg-slate-100">
        <img
          src={coverImage}
          alt={`Room ${room.roomNumber}`}
          className="w-full h-full object-cover"
        />
        <div className="absolute top-2.5 left-2.5">
          {getRoomTypeTag(room.roomType)}
        </div>
        <div className="absolute bottom-2.5 left-2.5 bg-black/60 backdrop-blur-md text-white text-[11px] font-semibold px-2 py-0.5 rounded">
          Floor {room.floor}
        </div>
      </div>

      {/* Details */}
      <div className="min-w-0 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-2">
            <div className="min-w-0">
              <h4 className="text-xl font-bold text-slate-900">Room {room.roomNumber}</h4>
              <p className="text-xs text-slate-500 line-clamp-2 sm:line-clamp-1 mt-0.5">{room.description}</p>
            </div>
            
            {!isUnavailable ? (
              <span className="self-start shrink-0 px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> Check dates
              </span>
            ) : (
              <span className="self-start shrink-0 px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> {unavailableLabel}
              </span>
            )}
          </div>

          {/* Bed capacity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 mb-3 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <span className="flex min-w-0 items-center gap-1.5 font-medium">
              <Users className="w-4 h-4 shrink-0 text-indigo-500" />
              Capacity: {room.capacity} Bed{room.capacity > 1 ? 's' : ''}
            </span>
            <span className="flex min-w-0 items-center gap-1.5 font-medium">
              <Bed className="w-4 h-4 shrink-0 text-indigo-500" />
              Daily Rate / Bed ({dayjs().format('MMM')}): ₹
              {getDailyRateForDate(room.pricePerMonth, dayjs()).toLocaleString(undefined, {
                maximumFractionDigits: 2,
              })}
              /day
            </span>
          </div>

          {/* Amenities checklist */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {room.amenities.map((item, idx) => (
              <div key={idx} className="flex min-w-0 items-start gap-1.5 text-xs text-slate-600">
                <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                <span className="min-w-0 break-words">{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Pricing & Booking action */}
        <div className="pt-4 mt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <span className="text-xs text-slate-400 font-medium">Monthly Rent / Bed</span>
            <div className="flex items-baseline gap-1 whitespace-nowrap">
              <span className="text-2xl font-extrabold text-indigo-600">
                ₹{room.pricePerMonth.toLocaleString()}
              </span>
              <span className="text-xs text-slate-500">/month</span>
            </div>
          </div>

          <Button
            type="primary"
            size="large"
            disabled={isUnavailable}
            onClick={() => onSelectBooking(room)}
            className="w-full sm:w-auto rounded-xl font-bold bg-indigo-600 hover:bg-indigo-700 h-11 px-4 sm:px-6 shadow-md shadow-indigo-100"
          >
            {isUnavailable ? unavailableLabel : 'Choose a Bed'}
          </Button>
        </div>

      </div>

    </div>
  );
};
