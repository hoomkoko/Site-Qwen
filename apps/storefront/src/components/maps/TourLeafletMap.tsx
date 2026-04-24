'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useMap } from 'react-leaflet';

const MapContainer = dynamic(() => import('react-leaflet').then((mod) => mod.MapContainer), {
  ssr: false,
  loading: () => <MapSkeleton />,
});
const TileLayer = dynamic(() => import('react-leaflet').then((mod) => mod.TileLayer), {
  ssr: false,
});
const Marker = dynamic(() => import('react-leaflet').then((mod) => mod.Marker), { ssr: false });
const Popup = dynamic(() => import('react-leaflet').then((mod) => mod.Popup), { ssr: false });
const Polyline = dynamic(() => import('react-leaflet').then((mod) => mod.Polyline), {
  ssr: false,
});

export interface TourMapPin {
  lat: number;
  lng: number;
  title: string;
  info?: string | null;
  glyph?: string;
  color?: string;
}

interface TourLeafletMapProps {
  pins: TourMapPin[];
  showRoute?: boolean;
  routeColor?: string;
  defaultCenter?: [number, number];
  defaultZoom?: number;
  scrollWheelZoom?: boolean;
  onReady?: () => void;
}

const ISTANBUL_CENTER: [number, number] = [41.0082, 28.9784];

function isValidPin(pin: TourMapPin) {
  return Number.isFinite(pin.lat) && Number.isFinite(pin.lng) && (pin.lat !== 0 || pin.lng !== 0);
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function createPinIcon(color = '#0f766e', glyph = '') {
  const safeGlyph = escapeHtml(glyph);

  return L.divIcon({
    className: 'sealand-tour-map-pin',
    html: `<div style="width:34px;height:34px;border-radius:9999px;background:${color};border:3px solid #fff;box-shadow:0 10px 24px rgba(15,23,42,.24);display:flex;align-items:center;justify-content:center;color:#fff;font:700 13px Arial,sans-serif;line-height:1;">${safeGlyph}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -18],
  });
}

function MapSkeleton() {
  return (
    <div className="flex h-full min-h-[240px] w-full items-center justify-center bg-slate-100 text-sm text-slate-500">
      Loading map...
    </div>
  );
}

function FitBounds({
  pins,
  defaultZoom,
  onReady,
}: {
  pins: TourMapPin[];
  defaultZoom: number;
  onReady?: () => void;
}) {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize();

    if (pins.length === 1) {
      map.setView([pins[0].lat, pins[0].lng], Math.max(defaultZoom, 14));
    } else if (pins.length > 1) {
      const bounds = L.latLngBounds(pins.map((pin) => [pin.lat, pin.lng] as [number, number]));
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15 });
    }

    const readyTimer = window.setTimeout(() => {
      map.invalidateSize();
      onReady?.();
    }, 0);

    return () => window.clearTimeout(readyTimer);
  }, [defaultZoom, map, onReady, pins]);

  return null;
}

export function TourLeafletMap({
  pins,
  showRoute = false,
  routeColor = '#c56161',
  defaultCenter = ISTANBUL_CENTER,
  defaultZoom = 13,
  scrollWheelZoom = false,
  onReady,
}: TourLeafletMapProps) {
  const validPins = useMemo(() => pins.filter(isValidPin), [pins]);
  const center: [number, number] = validPins.length
    ? [validPins[0].lat, validPins[0].lng]
    : defaultCenter;
  const routePositions = showRoute
    ? validPins.map((pin) => [pin.lat, pin.lng] as [number, number])
    : [];

  return (
    <MapContainer
      center={center}
      zoom={defaultZoom}
      scrollWheelZoom={scrollWheelZoom}
      className="h-full min-h-[240px] w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds pins={validPins} defaultZoom={defaultZoom} onReady={onReady} />

      {validPins.map((pin, index) => (
        <Marker
          key={`${pin.lat}-${pin.lng}-${index}`}
          position={[pin.lat, pin.lng]}
          icon={createPinIcon(pin.color, pin.glyph)}
        >
          <Popup>
            <div className="max-w-[220px]">
              <strong className="text-sm text-slate-900">{pin.title}</strong>
              {pin.info ? (
                <p className="mt-1 mb-0 text-xs leading-relaxed text-slate-600">{pin.info}</p>
              ) : null}
            </div>
          </Popup>
        </Marker>
      ))}

      {routePositions.length > 1 ? (
        <>
          <Polyline
            positions={routePositions}
            pathOptions={{ color: routeColor, opacity: 0.12, weight: 10 }}
          />
          <Polyline
            positions={routePositions}
            pathOptions={{ color: routeColor, opacity: 0.85, weight: 4 }}
          />
        </>
      ) : null}
    </MapContainer>
  );
}
