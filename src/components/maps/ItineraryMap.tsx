'use client';

import { GoogleMap, Marker, Polyline } from '@react-google-maps/api';
import { useMemo } from 'react';
import { useGoogleMaps } from './GoogleMapWrapper';
import { DEFAULT_CENTER, type NormalizedItineraryStop } from '@/lib/map-utils';

const containerStyle: React.CSSProperties = { width: '100%', height: '100%' };

const polylineOptions: google.maps.PolylineOptions = {
  strokeColor: '#c56161',
  strokeOpacity: 0.8,
  strokeWeight: 4,
};

const polylineBgOptions: google.maps.PolylineOptions = {
  strokeColor: '#c56161',
  strokeOpacity: 0.1,
  strokeWeight: 10,
};

interface Props {
  stops: NormalizedItineraryStop[];
  onLoad?: () => void;
}

export default function ItineraryMap({ stops, onLoad }: Props) {
  const { isLoaded } = useGoogleMaps();

  /* Build unique coords — shift duplicates slightly so markers don't overlap */
  const adjustedStops = useMemo(() => {
    const used: Record<string, number> = {};
    return stops.map((s) => {
      const key = `${s.lat.toFixed(6)},${s.lng.toFixed(6)}`;
      let lat = s.lat;
      let lng = s.lng;
      if (used[key]) {
        lat += 0.00015 * used[key];
        lng += 0.00015 * used[key];
        used[key]++;
      } else {
        used[key] = 1;
      }
      return { ...s, lat, lng };
    });
  }, [stops]);

  const path = useMemo(() => adjustedStops.map((s) => ({ lat: s.lat, lng: s.lng })), [adjustedStops]);

  const bounds = useMemo(() => {
    if (!isLoaded || adjustedStops.length === 0) return null;
    const b = new google.maps.LatLngBounds();
    adjustedStops.forEach((s) => b.extend({ lat: s.lat, lng: s.lng }));
    return b;
  }, [isLoaded, adjustedStops]);

  if (!isLoaded) return null;
  if (adjustedStops.length === 0) return null;

  return (
    <GoogleMap
      mapContainerStyle={containerStyle}
      center={bounds ? undefined : DEFAULT_CENTER}
      zoom={12}
      onLoad={(map) => {
        if (bounds) map.fitBounds(bounds, 50);
        onLoad?.();
      }}
      options={{
        scrollwheel: false,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      }}
    >
      {adjustedStops.map((stop, idx) => {
        const isStart = stop.type === 'pin-start' || idx === 0;
        return (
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
              fillColor: isStart ? '#ff5a5f' : '#c56161',
              fillOpacity: 1,
              strokeColor: '#fff',
              strokeWeight: 3,
            }}
            title={`${idx + 1}. ${stop.title}`}
          />
        );
      })}

      <Polyline path={path} options={polylineBgOptions} />
      <Polyline path={path} options={polylineOptions} />
    </GoogleMap>
  );
}
