import React from 'react';
import { Link } from 'react-router-dom';
import { Hostel } from '../types';
import { Star, MapPin, ShieldCheck, Utensils, Wifi, ArrowRight, Heart } from 'lucide-react';
import { Tag } from 'antd';

interface HostelCardProps {
  hostel: Hostel;
  isSaved?: boolean;
  isPending?: boolean;
  onToggleWishlist?: (hostel: Hostel) => void;
}

export const HostelCard: React.FC<HostelCardProps> = ({
  hostel,
  isSaved = false,
  isPending = false,
  onToggleWishlist,
}) => {
  const getGenderTag = (type: string) => {
    switch (type) {
      case 'boys':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-700">Boys</span>;
      case 'girls':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-rose-100 text-rose-700">Girls</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-violet-100 text-violet-700">Co-ed</span>;
    }
  };

  const coverImage =
    hostel.images && hostel.images.length > 0
      ? hostel.images[0]
      : 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80';

  return (
    <div className="group bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-xl hover:border-indigo-200 transition-all duration-300 flex flex-col overflow-hidden">
      
      {/* Cover Image & Badges */}
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
        <img
          src={coverImage}
          alt={hostel.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
          decoding="async"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"></div>

        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex items-center gap-2">
          {getGenderTag(hostel.genderType)}
          {hostel.status === 'approved' && (
            <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-500/90 backdrop-blur-md text-white flex items-center gap-1 shadow-sm">
              <ShieldCheck className="w-3.5 h-3.5" /> Verified
            </span>
          )}
        </div>

        {onToggleWishlist && (
          <button
            type="button"
            aria-label={isSaved ? `Remove ${hostel.name} from saved hostels` : `Save ${hostel.name}`}
            aria-pressed={isSaved}
            disabled={isPending}
            onClick={() => onToggleWishlist(hostel)}
            className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-slate-500 shadow-md transition-colors hover:text-rose-600 disabled:cursor-wait disabled:opacity-70"
          >
            <Heart className={`h-5 w-5 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
          </button>
        )}

        {/* Rating Badge */}
        <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-lg flex items-center gap-1.5 shadow-md">
          <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
          <span className="text-xs font-bold text-slate-800">
            {hostel.rating > 0 ? hostel.rating.toFixed(1) : 'New'}
          </span>
          {hostel.numReviews > 0 && (
            <span className="text-[11px] text-slate-500">({hostel.numReviews})</span>
          )}
        </div>

        {hostel.mealIncluded && (
          <div className="absolute bottom-3 right-3 bg-indigo-900/80 backdrop-blur-md text-white text-[11px] font-medium px-2 py-1 rounded-md flex items-center gap-1">
            <Utensils className="w-3 h-3 text-indigo-300" /> Meals Included
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* City & Address */}
          <div className="flex items-center gap-1 text-xs text-slate-500 mb-1.5">
            <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span className="truncate">{hostel.city}, {hostel.state}</span>
          </div>

          {/* Title */}
          <h3 className="font-bold text-slate-900 text-lg leading-snug line-clamp-1 group-hover:text-indigo-600 transition-colors">
            {hostel.name}
          </h3>

          <p className="text-xs text-slate-500 line-clamp-2 mt-1.5 leading-relaxed">
            {hostel.description}
          </p>

          {/* Amenities pills */}
          <div className="flex flex-wrap gap-1.5 mt-3">
            {hostel.amenities.slice(0, 3).map((amenity, idx) => (
              <span
                key={idx}
                className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600"
              >
                {amenity}
              </span>
            ))}
            {hostel.amenities.length > 3 && (
              <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-md bg-slate-50 text-slate-400">
                +{hostel.amenities.length - 3} more
              </span>
            )}
          </div>
        </div>

        {/* Price & Action */}
        <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-400 block font-medium">Starts from</span>
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-black text-indigo-600">
                ₹{hostel.startingPrice.toLocaleString()}
              </span>
              <span className="text-xs text-slate-500">/mo</span>
            </div>
          </div>

          <Link
            to={`/hostels/${hostel._id}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold shadow-sm hover:shadow-indigo-200 transition-all"
          >
            <span>View Rooms</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

      </div>

    </div>
  );
};
