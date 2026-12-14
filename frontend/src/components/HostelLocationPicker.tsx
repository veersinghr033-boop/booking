import React, { useEffect } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Button, message } from 'antd';
import { Crosshair } from 'lucide-react';
import { HostelCoordinates } from '../types';
import { INDIA_CENTER, MapSizeInvalidator, hostelPinIcon } from './HostelMap';

interface HostelLocationPickerProps {
  value?: HostelCoordinates | null;
  onChange?: (coordinates: HostelCoordinates) => void;
}

const isValidLocation = (value?: HostelCoordinates | null): value is HostelCoordinates =>
  typeof value?.latitude === 'number' &&
  Number.isFinite(value.latitude) &&
  typeof value.longitude === 'number' &&
  Number.isFinite(value.longitude);

interface PickerMapProps {
  coordinates: HostelCoordinates | null;
  onChange?: (coordinates: HostelCoordinates) => void;
}

const PickerMap: React.FC<PickerMapProps> = ({ coordinates, onChange }) => {
  const map = useMapEvents({
    click(event) {
      onChange?.({ latitude: event.latlng.lat, longitude: event.latlng.lng });
    },
  });

  useEffect(() => {
    if (coordinates) {
      map.setView([coordinates.latitude, coordinates.longitude], 15);
    } else {
      map.setView(INDIA_CENTER, 5);
    }
  }, [coordinates, map]);

  const handleDragEnd = (event: L.LeafletEvent) => {
    const marker = event.target as L.Marker;
    const position = marker.getLatLng();
    onChange?.({ latitude: position.lat, longitude: position.lng });
  };

  if (!coordinates) return null;
  return (
    <Marker
      position={[coordinates.latitude, coordinates.longitude]}
      draggable
      icon={hostelPinIcon}
      eventHandlers={{ dragend: handleDragEnd }}
    />
  );
};

export const HostelLocationPicker: React.FC<HostelLocationPickerProps> = ({
  value,
  onChange,
}) => {
  const coordinates = isValidLocation(value) ? value : null;

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      message.error('Location access is not available in this browser');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords: location }) => {
        onChange?.({ latitude: location.latitude, longitude: location.longitude });
      },
      () => message.error('Could not access your location. You can place the pin on the map instead.'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500">
          Click the map or drag the pin to the hostel entrance.
        </p>
        <Button
          type="default"
          size="small"
          icon={<Crosshair className="h-3.5 w-3.5" />}
          onClick={useMyLocation}
          className="rounded-lg self-start sm:self-auto"
        >
          Use my location
        </Button>
      </div>
      <div className="h-64 w-full overflow-hidden rounded-xl border border-slate-200">
        <MapContainer
          center={coordinates ? [coordinates.latitude, coordinates.longitude] : INDIA_CENTER}
          zoom={coordinates ? 15 : 5}
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <MapSizeInvalidator />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <PickerMap coordinates={coordinates} onChange={onChange} />
        </MapContainer>
      </div>
      <p className="text-[11px] text-slate-500">
        {coordinates
          ? `Selected: ${coordinates.latitude.toFixed(5)}, ${coordinates.longitude.toFixed(5)}`
          : 'Location is optional. No map location is selected.'}
      </p>
    </div>
  );
};
