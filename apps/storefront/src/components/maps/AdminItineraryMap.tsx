'use client';

import { GoogleMap, Polyline } from '@react-google-maps/api';
import { useMemo, useCallback, useState } from 'react';
import { useGoogleMaps } from './GoogleMapWrapper';
import { AdvancedMarker } from './AdvancedMarker';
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

  const validStops = useMemo(() => stops.filter((s) => s.lat && s.lng), [stops]);

  const path = useMemo(() => validStops.map((s) => ({ lat: s.lat, lng: s.lng })), [validStops]);

  const bounds = useMemo(() => {
    if (!isLoaded || validStops.length === 0) return null;
    const b = new google.maps.LatLngBounds();
    validStops.forEach((s) => b.extend({ lat: s.lat, lng: s.lng }));
    return b;
  }, [isLoaded, validStops]);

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
        if (bounds && validStops.length > 0) m.fitBounds(bounds, 50);
      }}
      options={{
        mapId: mapId || undefined,
        scrollwheel: true,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      }}
    >
      {validStops.map((stop, idx) => (
        <AdvancedMarker
          key={idx}
          map={map}
          position={{ lat: stop.lat, lng: stop.lng }}
          title={stop.title}
          pin={{
            background: idx === 0 ? '#ff5a5f' : '#c56161',
            borderColor: '#fff',
            glyphColor: '#fff',
            glyph: String(idx + 1),
          }}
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
