'use client';

import { GoogleMap } from '@react-google-maps/api';
import { useMemo, useCallback, useState } from 'react';
import { useGoogleMaps } from './GoogleMapWrapper';
import { AdvancedMarker } from './AdvancedMarker';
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
  const { isLoaded, mapId } = useGoogleMaps();
  const [map, setMap] = useState<google.maps.Map | null>(null);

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
      onLoad={(m) => {
        setMap(m);
        if (bounds && validPoints.length > 0) m.fitBounds(bounds, 50);
      }}
      options={{
        mapId: mapId || undefined,
        scrollwheel: true,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      }}
    >
      {validPoints.map((mp, idx) => (
        <AdvancedMarker
          key={idx}
          map={map}
          position={{ lat: mp.lat, lng: mp.lng }}
          title={mp.address}
          pin={{
            background: '#0f766e',
            borderColor: '#fff',
            glyphColor: '#fff',
          }}
        />
      ))}
    </GoogleMap>
  );
}
