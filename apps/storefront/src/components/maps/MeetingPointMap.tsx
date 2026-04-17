'use client';

import { GoogleMap, Marker } from '@react-google-maps/api';
import { useMemo } from 'react';
import { useGoogleMaps } from './GoogleMapWrapper';
import { DEFAULT_CENTER, type NormalizedMeetingPoint } from '@/lib/map-utils';

const containerStyle: React.CSSProperties = { width: '100%', height: '100%' };

interface Props {
  points: NormalizedMeetingPoint[];
}

export default function MeetingPointMap({ points }: Props) {
  const { isLoaded } = useGoogleMaps();

  const bounds = useMemo(() => {
    if (!isLoaded || points.length === 0) return null;
    const b = new google.maps.LatLngBounds();
    points.forEach((p) => b.extend({ lat: p.lat, lng: p.lng }));
    return b;
  }, [isLoaded, points]);

  if (!isLoaded || points.length === 0) return null;

  return (
    <GoogleMap
      mapContainerStyle={containerStyle}
      center={bounds ? undefined : DEFAULT_CENTER}
      zoom={14}
      onLoad={(map) => {
        if (bounds) map.fitBounds(bounds, 50);
        // Limit max zoom after fitBounds
        const listener = google.maps.event.addListenerOnce(map, 'idle', () => {
          if ((map.getZoom() ?? 16) > 15) map.setZoom(15);
          google.maps.event.removeListener(listener);
        });
      }}
      options={{
        scrollwheel: false,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      }}
    >
      {points.map((mp, idx) => (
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
