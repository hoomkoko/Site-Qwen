'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { type NormalizedItineraryStop } from '@/lib/map-utils';
import { TourGoogleMap, type TourMapPin } from './TourGoogleMap';

interface Props {
  stops: NormalizedItineraryStop[];
  onLoad?: () => void;
}

export default function ItineraryMap({ stops, onLoad }: Props) {
  const hasReportedReadyRef = useRef(false);

  const adjustedStops = useMemo(() => {
    const used: Record<string, number> = {};
    return stops.map((stop) => {
      const key = `${stop.lat.toFixed(6)},${stop.lng.toFixed(6)}`;
      let lat = stop.lat;
      let lng = stop.lng;

      if (used[key]) {
        lat += 0.00015 * used[key];
        lng += 0.00015 * used[key];
        used[key]++;
      } else {
        used[key] = 1;
      }

      return { ...stop, lat, lng };
    });
  }, [stops]);

  useEffect(() => {
    hasReportedReadyRef.current = false;
  }, [adjustedStops]);

  const pins = useMemo<TourMapPin[]>(
    () =>
      adjustedStops.map((stop, index) => ({
        lat: stop.lat,
        lng: stop.lng,
        title: stop.title,
        info: stop.info ?? stop.description,
        glyph: String(index + 1),
        color: stop.type === 'pin-start' || index === 0 ? '#ff5a5f' : '#c56161',
      })),
    [adjustedStops]
  );

  const handleReady = useCallback(() => {
    if (hasReportedReadyRef.current) return;
    hasReportedReadyRef.current = true;
    onLoad?.();
  }, [onLoad]);

  if (pins.length === 0) return null;

  return <TourGoogleMap pins={pins} showRoute routeColor="#c56161" onReady={handleReady} />;
}
