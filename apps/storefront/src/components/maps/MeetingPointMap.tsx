'use client';

import { GoogleMap } from '@react-google-maps/api';
import { useMemo, useState } from 'react';
import { useGoogleMaps } from './GoogleMapWrapper';
import { AdvancedMarker } from './AdvancedMarker';
import { DEFAULT_CENTER, type NormalizedMeetingPoint } from '@/lib/map-utils';

const containerStyle: React.CSSProperties = { width: '100%', height: '100%' };

interface Props {
  points: NormalizedMeetingPoint[];
}

export default function MeetingPointMap({ points }: Props) {
  const { isLoaded, mapId } = useGoogleMaps();
  const [map, setMap] = useState<google.maps.Map | null>(null);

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
      onLoad={(m) => {
        setMap(m);
        if (bounds) m.fitBounds(bounds, 50);
        const listener = google.maps.event.addListenerOnce(m, 'idle', () => {
          if ((m.getZoom() ?? 16) > 15) m.setZoom(15);
          google.maps.event.removeListener(listener);
        });
      }}
      options={{
        mapId: mapId || undefined,
        scrollwheel: false,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      }}
    >
      {points.map((mp, idx) => (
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
