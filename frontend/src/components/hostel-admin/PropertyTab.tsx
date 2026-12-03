import React from 'react';
import { Button, Popconfirm, Tag } from 'antd';
import { Trash2, Upload } from 'lucide-react';
import { Hostel } from '../../types';

interface PropertyTabProps {
  hostel: Hostel;
  uploadingImages: boolean;
  deletingPhotoIndex: number | null;
  readOnly?: boolean;
  onUploadPhotos: () => void;
  onDeletePhoto: (index: number) => void;
  onEditHostel: () => void;
}

export const PropertyTab: React.FC<PropertyTabProps> = ({
  hostel,
  uploadingImages,
  deletingPhotoIndex,
  readOnly = false,
  onUploadPhotos,
  onDeletePhoto,
  onEditHostel,
}) => (
  <div className="space-y-6 pt-2">
    <div className="rounded-2xl border border-slate-200 p-5 bg-slate-50/60 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">Hostel Photo Gallery</h3>
          <p className="text-xs text-slate-500">
            Upload high-quality photos of rooms, dining lounge, and exterior ({hostel.images.length} uploaded)
          </p>
        </div>
        {!readOnly && (
          <Button
            type="primary"
            icon={<Upload className="w-4 h-4" />}
            loading={uploadingImages}
            onClick={onUploadPhotos}
            className="rounded-xl bg-indigo-600 font-bold"
          >
            Upload Hostel Photos
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {hostel.images.map((image, index) => (
          <div
            key={index}
            className="group relative aspect-[16/10] rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm"
          >
            <img
              src={image}
              alt={`${hostel.name} photo ${index + 1}`}
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
            />
            {!readOnly && (
              <Popconfirm
                title={index === 0 ? 'Delete the main photo? The next photo will become the cover.' : 'Delete this hostel photo?'}
                okText="Delete"
                okButtonProps={{ danger: true }}
                onConfirm={() => onDeletePhoto(index)}
              >
                <Button
                  danger
                  type="primary"
                  size="small"
                  icon={<Trash2 className="w-4 h-4" />}
                  loading={deletingPhotoIndex === index}
                  aria-label={`Delete hostel photo ${index + 1}`}
                  className="absolute right-2 top-2 opacity-100 shadow-sm sm:opacity-0 sm:group-hover:opacity-100"
                />
              </Popconfirm>
            )}
          </div>
        ))}
      </div>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="rounded-2xl border border-slate-200 p-5 space-y-4 bg-white">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">Property Overview</h3>
          {!readOnly && (
            <Button size="small" onClick={onEditHostel} className="rounded-lg font-semibold">
              Edit Info
            </Button>
          )}
        </div>
        <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
          {hostel.description}
        </p>
        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
          <div>
            <span className="text-slate-400 block">Category</span>
            <span className="font-bold text-slate-800 capitalize">{hostel.genderType}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Meals</span>
            <span className="font-bold text-slate-800">
              {hostel.mealIncluded ? 'Included in Rent' : 'Not Included'}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block">Contact Phone</span>
            <span className="font-bold text-slate-800">{hostel.contactPhone || 'N/A'}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Contact Email</span>
            <span className="font-bold text-slate-800 break-all">{hostel.contactEmail || 'N/A'}</span>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 p-5 space-y-4 bg-white">
        <div>
          <h3 className="text-base font-bold text-slate-900 mb-2">Facilities & Amenities</h3>
          <div className="flex flex-wrap gap-1.5">
            {hostel.amenities.map((amenity, index) => (
              <Tag key={index} color="geekblue" className="rounded-md m-0 text-xs font-medium">
                {amenity}
              </Tag>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100">
          <h3 className="text-base font-bold text-slate-900 mb-2">House Rules</h3>
          <ul className="space-y-1.5 text-xs text-slate-600">
            {hostel.rules.map((rule, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 mt-1.5 shrink-0" />
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  </div>
);
