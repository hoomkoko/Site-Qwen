'use client';

import { GoogleMap, Marker } from '@react-google-maps/api';
import { useGoogleMaps } from './GoogleMapWrapper';

const containerStyle: React.CSSProperties = { width: '100%', height: '100%' };

/** SeaLand office — Hobyar, Cağaloğlu Yokuşu, Fatih / İstanbul */
const OFFICE = { lat: 41.0129, lng: 28.97495 };

export default function ContactMap() {
  const { isLoaded } = useGoogleMaps();

  if (!isLoaded) return null;

  return (
    <GoogleMap
      mapContainerStyle={containerStyle}
      center={OFFICE}
      zoom={16}
      options={{
        scrollwheel: false,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      }}
    >
      <Marker
        position={OFFICE}
        title="SeaLand Trip"
      />
    </GoogleMap>
  );
}
