'use client';

import { useMemo } from 'react';
import { type NormalizedMeetingPoint } from '@/lib/map-utils';
import { TourLeafletMap, type TourMapPin } from './TourLeafletMap';

interface Props {
  points: NormalizedMeetingPoint[];
}

export default function MeetingPointMap({ points }: Props) {
  const pins = useMemo<TourMapPin[]>(
    () =>
      points.map((point, index) => ({
        lat: point.lat,
        lng: point.lng,
        title: point.address,
        info: point.instructions,
        glyph: String(index + 1),
        color: '#0f766e',
      })),
    [points]
  );

  if (pins.length === 0) return null;

  return <TourLeafletMap pins={pins} defaultZoom={14} />;
}
