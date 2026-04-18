'use client';

import { GoogleMap, Marker, Polyline, InfoWindow } from '@react-google-maps/api';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useGoogleMaps } from './GoogleMapWrapper';
import { DEFAULT_CENTER, type NormalizedItineraryStop } from '@/lib/map-utils';

const containerStyle: React.CSSProperties = { width: '100%', height: '100%' };

const polylineOptions = {
  strokeColor: '#c56161',
  strokeOpacity: 0.8,
  strokeWeight: 4,
};

const polylineBgOptions = {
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
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const hasReportedReadyRef = useRef(false);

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

  useEffect(() => {
    hasReportedReadyRef.current = false;
  }, [adjustedStops]);

  const path = useMemo(
    () => adjustedStops.map((s) => ({ lat: s.lat, lng: s.lng })),
    [adjustedStops]
  );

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
      }}
      onTilesLoaded={() => {
        if (hasReportedReadyRef.current) return;
        hasReportedReadyRef.current = true;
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
            onClick={() => setActiveIdx(idx)}
          >
            {activeIdx === idx && stop.info && (
              <InfoWindow onCloseClick={() => setActiveIdx(null)}>
                <div style={{ maxWidth: 220, padding: '2px 0' }}>
                  <strong style={{ fontSize: 13, color: '#1e293b' }}>{stop.title}</strong>
                  <p style={{ fontSize: 12, color: '#475569', margin: '4px 0 0' }}>{stop.info}</p>
                </div>
              </InfoWindow>
            )}
          </Marker>
        );
      })}

      <Polyline path={path} options={polylineBgOptions} />
      <Polyline path={path} options={polylineOptions} />
    </GoogleMap>
  );
}
