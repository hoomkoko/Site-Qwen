'use client';

import { GoogleMap, Marker } from '@react-google-maps/api';
import { useMemo, useCallback } from 'react';
import { useGoogleMaps } from './GoogleMapWrapper';
import { DEFAULT_CENTER } from '@/lib/map-utils';

const containerStyle: React.CSSProperties = { width: '100%', height: '100%' };

interface MeetingPoint {
  address: string;
  instructions: string;
  lat: number;
  lng: number;
  mapUrl?: string;
}

interface Props {
  points: MeetingPoint[];
  onMapClick: (lat: number, lng: number) => void;
}

export default function AdminMeetingMap({ points, onMapClick }: Props) {
  const { isLoaded } = useGoogleMaps();

  const handleClick = useCallback(
    (e: google.maps.MapMouseEvent) => {
      if (e.latLng) {
        onMapClick(e.latLng.lat(), e.latLng.lng());
      }
    },
    [onMapClick]
  );

  const validPoints = useMemo(() => points.filter((p) => p.lat && p.lng), [points]);

  const bounds = useMemo(() => {
    if (!isLoaded || validPoints.length === 0) return null;
    const b = new google.maps.LatLngBounds();
    validPoints.forEach((p) => b.extend({ lat: p.lat, lng: p.lng }));
    return b;
  }, [isLoaded, validPoints]);

  if (!isLoaded)
    return (
      <div style={{ width: '100%', height: '100%', background: '#f1f5f9', borderRadius: 12 }} />
    );

  return (
    <GoogleMap
      mapContainerStyle={containerStyle}
      center={DEFAULT_CENTER}
      zoom={12}
      onClick={handleClick}
      onLoad={(map) => {
        if (bounds && validPoints.length > 0) map.fitBounds(bounds, 50);
      }}
      options={{
        scrollwheel: true,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      }}
    >
      {validPoints.map((mp, idx) => (
        <Marker
          key={idx}
          position={{ lat: mp.lat, lng: mp.lng }}
          icon={{
            path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z',
            fillColor: '#0f766e',
            fillOpacity: 1,
            strokeColor: '#fff',
            strokeWeight: 2,
            scale: 1.5,
            anchor: new google.maps.Point(12, 22),
          }}
          title={mp.address}
        />
      ))}
    </GoogleMap>
  );
}
