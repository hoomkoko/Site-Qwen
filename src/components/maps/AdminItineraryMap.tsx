'use client';

import { GoogleMap, Marker, Polyline } from '@react-google-maps/api';
import { useMemo, useCallback } from 'react';
import { useGoogleMaps } from './GoogleMapWrapper';
import { DEFAULT_CENTER } from '@/lib/map-utils';

const containerStyle: React.CSSProperties = { width: '100%', height: '100%' };

interface ItineraryStop {
  title: string;
  type: string;
  description: string;
  duration: string;
  lat: number;
  lng: number;
}

interface Props {
  stops: ItineraryStop[];
  onMapClick: (lat: number, lng: number) => void;
}

export default function AdminItineraryMap({ stops, onMapClick }: Props) {
  const { isLoaded } = useGoogleMaps();

  const handleClick = useCallback(
    (e: google.maps.MapMouseEvent) => {
      if (e.latLng) {
        onMapClick(e.latLng.lat(), e.latLng.lng());
      }
    },
    [onMapClick]
  );

  const path = useMemo(
    () => stops.filter((s) => s.lat && s.lng).map((s) => ({ lat: s.lat, lng: s.lng })),
    [stops]
  );

  const bounds = useMemo(() => {
    if (!isLoaded || stops.length === 0) return null;
    const b = new google.maps.LatLngBounds();
    stops.filter((s) => s.lat && s.lng).forEach((s) => b.extend({ lat: s.lat, lng: s.lng }));
    return b;
  }, [isLoaded, stops]);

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
        if (bounds && stops.length > 0) map.fitBounds(bounds, 50);
      }}
      options={{
        scrollwheel: true,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      }}
    >
      {stops
        .filter((s) => s.lat && s.lng)
        .map((stop, idx) => (
          <Marker
            key={idx}
            position={{ lat: stop.lat, lng: stop.lng }}
            label={{
              text: String(idx + 1),
              color: '#fff',
              fontWeight: '700',
              fontSize: '13px',
            }}
            icon={{
              path: google.maps.SymbolPath.CIRCLE,
              scale: 16,
              fillColor: idx === 0 ? '#ff5a5f' : '#c56161',
              fillOpacity: 1,
              strokeColor: '#fff',
              strokeWeight: 3,
            }}
            title={stop.title}
          />
        ))}

      {path.length > 1 && (
        <>
          <Polyline
            path={path}
            options={{ strokeColor: '#c56161', strokeOpacity: 0.1, strokeWeight: 10 }}
          />
          <Polyline
            path={path}
            options={{ strokeColor: '#c56161', strokeOpacity: 0.8, strokeWeight: 4 }}
          />
        </>
      )}
    </GoogleMap>
  );
}
