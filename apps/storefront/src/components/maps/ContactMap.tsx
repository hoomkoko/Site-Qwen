'use client';

import { GoogleMap } from '@react-google-maps/api';
import { useState } from 'react';
import { useGoogleMaps } from './GoogleMapWrapper';
import { AdvancedMarker } from './AdvancedMarker';

const containerStyle: React.CSSProperties = { width: '100%', height: '100%' };

/** SeaLand office — Hobyar, Cağaloğlu Yokuşu, Fatih / İstanbul */
const OFFICE = { lat: 41.0129, lng: 28.97495 };

export default function ContactMap() {
  const { isLoaded, mapId } = useGoogleMaps();
  const [map, setMap] = useState<google.maps.Map | null>(null);

  if (!isLoaded) return null;

  return (
    <GoogleMap
      mapContainerStyle={containerStyle}
      center={OFFICE}
      zoom={16}
      onLoad={setMap}
      options={{
        mapId: mapId || undefined,
        scrollwheel: false,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      }}
    >
      <AdvancedMarker map={map} position={OFFICE} title="SeaLand Trip" />
    </GoogleMap>
  );
}
