import React, { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Hostel } from '../types';

interface LocatedHostel extends Hostel {
  latitude: number;
  longitude: number;
}

interface HostelMapProps {
  hostels: Hostel[];
  className?: string;
}

export const INDIA_CENTER: [number, number] = [20.5937, 78.9629];

export const hostelPinIcon = L.divIcon({
  className: '',
  html: '<div style="width:24px;height:24px;background:#4f46e5;border:3px solid #fff;border-radius:50% 50% 50% 0;box-shadow:0 2px 6px #0f172a66;transform:rotate(-45deg)"></div>',
  iconSize: [24, 24],
  iconAnchor: [12, 21],
});

const isLocatedHostel = (hostel: Hostel): hostel is LocatedHostel =>
  typeof hostel.latitude === 'number' &&
  Number.isFinite(hostel.latitude) &&
  hostel.latitude >= -90 &&
  hostel.latitude <= 90 &&
  typeof hostel.longitude === 'number' &&
  Number.isFinite(hostel.longitude) &&
  hostel.longitude >= -180 &&
  hostel.longitude <= 180;

const MapViewport: React.FC<{ positions: [number, number][] }> = ({ positions }) => {
  const map = useMap();

  useEffect(() => {
    if (positions.length === 0) {
      map.setView(INDIA_CENTER, 5);
    } else if (positions.length === 1) {
      map.setView(positions[0], 16);
    } else {
      map.fitBounds(positions, { padding: [28, 28], maxZoom: 13 });
    }
  }, [map, positions]);

  return null;
};

export const MapSizeInvalidator: React.FC = () => {
  const map = useMap();

  useEffect(() => {
    let frame = 0;
    const invalidateSize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => map.invalidateSize({ pan: false }));
    };
    const container = map.getContainer();
    const observer = new ResizeObserver(invalidateSize);

    observer.observe(container);
    window.addEventListener('resize', invalidateSize);
    invalidateSize();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', invalidateSize);
    };
  }, [map]);

  return null;
};

export const HostelMap: React.FC<HostelMapProps> = ({ hostels, className = 'h-[480px]' }) => {
  const locatedHostels = useMemo(() => hostels.filter(isLocatedHostel), [hostels]);
  const positions = useMemo<[number, number][]>(
    () => locatedHostels.map((hostel) => [hostel.latitude, hostel.longitude]),
    [locatedHostels]
  );
  const initialCenter = positions[0] || INDIA_CENTER;
  const googleMapsUrl =
    locatedHostels.length === 1
      ? `https://www.google.com/maps/search/?api=1&query=${locatedHostels[0].latitude},${locatedHostels[0].longitude}`
      : null;

  return (
    <div className={`relative w-full overflow-hidden rounded-2xl border border-slate-200 ${className}`}>
      {locatedHostels.length > 0 ? (
        <>
          <MapContainer
            center={initialCenter}
            zoom={positions.length === 1 ? 16 : 5}
            scrollWheelZoom={false}
            className="z-0 h-full w-full"
          >
            <MapSizeInvalidator />
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapViewport positions={positions} />
            {locatedHostels.map((hostel) => (
              <Marker
                key={hostel._id}
                position={[hostel.latitude, hostel.longitude]}
                icon={hostelPinIcon}
              >
                <Popup>
                  <div className="min-w-36 space-y-1 text-xs">
                    <p className="font-bold text-slate-900">{hostel.name}</p>
                    <p>From ₹{hostel.startingPrice.toLocaleString()}/mo</p>
                    <p>Rating: {hostel.rating > 0 ? hostel.rating.toFixed(1) : 'New'}</p>
                    <Link
                      to={`/hostels/${hostel._id}`}
                      className="inline-block pt-1 font-bold text-indigo-600"
                    >
                      View hostel
                    </Link>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
          {googleMapsUrl && (
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute right-3 top-3 z-[500] rounded-lg bg-white px-3 py-2 text-xs font-semibold text-indigo-700 shadow-md hover:bg-indigo-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              Open in Google Maps
            </a>
          )}
        </>
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-slate-50 px-4">
          <span className="rounded-xl bg-white/95 px-4 py-3 text-center text-xs font-semibold text-slate-600 shadow-md">
            No hostel locations are available for these results.
          </span>
        </div>
      )}
    </div>
  );
};
