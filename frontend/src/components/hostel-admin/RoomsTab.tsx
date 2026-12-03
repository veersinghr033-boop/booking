import React from 'react';
import { Button, Empty, Popconfirm, Select, Tag } from 'antd';
import { Edit, Plus, Trash2, Upload } from 'lucide-react';
import dayjs from 'dayjs';
import { Room } from '../../types';
import { getDailyRateForDate } from '../../utils/pricing';

interface RoomsTabProps {
  rooms: Room[];
  typeFilter: string;
  onTypeFilterChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  readOnly?: boolean;
  uploadingRoomId: string | null;
  onAddRoom: () => void;
  onEditRoom: (room: Room) => void;
  onDeleteRoom: (roomId: string) => void;
  onUploadRoomPhoto: (roomId: string) => void;
}

export const RoomsTab: React.FC<RoomsTabProps> = ({
  rooms,
  typeFilter,
  onTypeFilterChange,
  statusFilter,
  onStatusFilterChange,
  readOnly = false,
  uploadingRoomId,
  onAddRoom,
  onEditRoom,
  onDeleteRoom,
  onUploadRoomPhoto,
}) => (
  <div className="space-y-5 pt-2">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={typeFilter}
          onChange={onTypeFilterChange}
          className="w-36"
          options={[
            { value: 'all', label: 'All Types' },
            { value: 'Single', label: 'Single' },
            { value: 'Double', label: 'Double' },
            { value: 'Triple', label: 'Triple' },
            { value: 'Dormitory', label: 'Dormitory' },
          ]}
        />
        <Select
          value={statusFilter}
          onChange={onStatusFilterChange}
          className="w-40"
          options={[
            { value: 'all', label: 'All Statuses' },
            { value: 'available', label: 'Available' },
            { value: 'occupied', label: 'Occupied' },
            { value: 'maintenance', label: 'Maintenance' },
          ]}
        />
      </div>
      {!readOnly && (
        <Button
          type="primary"
          icon={<Plus className="w-4 h-4" />}
          onClick={onAddRoom}
          className="rounded-xl bg-indigo-600 font-bold"
        >
          Add Room
        </Button>
      )}
    </div>

    {rooms.length === 0 ? (
      <Empty description="No rooms match your filters" className="py-12" />
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {rooms.map((room) => {
          const roomImage =
            room.images?.[0] ||
            'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=600&q=80';
          const dailyRate = getDailyRateForDate(room.pricePerMonth, dayjs());

          return (
            <div
              key={room._id}
              className="rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-md hover:border-indigo-200 transition-all overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="relative h-40 bg-slate-100 overflow-hidden">
                  <img
                    src={roomImage}
                    alt={`Room ${room.roomNumber}`}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <Tag
                      color={
                        room.status === 'available'
                          ? 'green'
                          : room.status === 'maintenance'
                          ? 'red'
                          : 'orange'
                      }
                      className="font-bold m-0 shadow-sm"
                    >
                      {room.status.toUpperCase()}
                    </Tag>
                  </div>
                  <div className="absolute bottom-2.5 left-3 bg-slate-900/75 backdrop-blur-sm text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-md">
                    Floor {room.floor} · {room.roomType}
                  </div>
                </div>

                <div className="p-5 pb-3">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="text-lg font-black text-slate-900">Room {room.roomNumber}</h4>
                    <span className="text-xs font-bold text-indigo-600">
                      {room.capacity} Bed{room.capacity > 1 ? 's' : ''}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-2 mb-3">{room.description}</p>

                  <div className="text-xs text-slate-600 space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-100 mb-3">
                    <div className="flex justify-between">
                      <span>Monthly / Bed:</span>
                      <span className="font-bold text-slate-900">
                        ₹{room.pricePerMonth.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Daily / Bed ({dayjs().format('MMM')}):</span>
                      <span className="font-bold text-slate-900">
                        ₹{dailyRate.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {room.amenities.slice(0, 3).map((amenity, index) => (
                      <span
                        key={index}
                        className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium"
                      >
                        {amenity}
                      </span>
                    ))}
                    {room.amenities.length > 3 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-50 text-slate-400">
                        +{room.amenities.length - 3}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {!readOnly && (
                <div className="flex items-center justify-between gap-2 px-5 py-3 bg-slate-50/70 border-t border-slate-100">
                  <Button
                    size="small"
                    icon={<Upload className="w-3.5 h-3.5" />}
                    loading={uploadingRoomId === room._id}
                    onClick={() => onUploadRoomPhoto(room._id)}
                    className="rounded-lg text-xs font-semibold"
                  >
                    Upload Photo
                  </Button>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="small"
                      icon={<Edit className="w-3.5 h-3.5" />}
                      onClick={() => onEditRoom(room)}
                      className="rounded-lg"
                    >
                      Edit
                    </Button>
                    <Popconfirm
                      title="Delete Room?"
                      description="Make sure there are no pending or confirmed bookings in this room."
                      onConfirm={() => onDeleteRoom(room._id)}
                      okText="Yes, Delete"
                      cancelText="Cancel"
                      okButtonProps={{ danger: true }}
                    >
                      <Button
                        size="small"
                        danger
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                        className="rounded-lg"
                      />
                    </Popconfirm>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    )}
  </div>
);
