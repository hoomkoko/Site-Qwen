'use client';

import { GoogleMap, Polyline, InfoWindow } from '@react-google-maps/api';
import { useMemo, useState } from 'react';
import { useGoogleMaps } from './GoogleMapWrapper';
import { AdvancedMarker } from './AdvancedMarker';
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
  const { isLoaded, mapId } = useGoogleMaps();
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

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
      onLoad={(m) => {
        setMap(m);
        if (bounds) m.fitBounds(bounds, 50);
        onLoad?.();
      }}
      options={{
        mapId: mapId || undefined,
        scrollwheel: false,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      }}
    >
      {adjustedStops.map((stop, idx) => {
        const isStart = stop.type === 'pin-start' || idx === 0;
        return (
          <AdvancedMarker
            key={idx}
            map={map}
            position={{ lat: stop.lat, lng: stop.lng }}
            title={`${idx + 1}. ${stop.title}`}
            onClick={() => setActiveIdx(idx)}
            pin={{
              background: isStart ? '#ff5a5f' : '#c56161',
              borderColor: '#fff',
              glyphColor: '#fff',
              glyph: String(idx + 1),
            }}
          />
        );
      })}

      {activeIdx !== null && adjustedStops[activeIdx]?.info && (
        <InfoWindow
          position={{
            lat: adjustedStops[activeIdx].lat,
            lng: adjustedStops[activeIdx].lng,
          }}
          onCloseClick={() => setActiveIdx(null)}
        >
          <div style={{ maxWidth: 220, padding: '2px 0' }}>
            <strong style={{ fontSize: 13, color: '#1e293b' }}>
              {adjustedStops[activeIdx].title}
            </strong>
            <p style={{ fontSize: 12, color: '#475569', margin: '4px 0 0' }}>
              {adjustedStops[activeIdx].info}
            </p>
          </div>
        </InfoWindow>
      )}

      <Polyline path={path} options={polylineBgOptions} />
      <Polyline path={path} options={polylineOptions} />
    </GoogleMap>
  );
}
