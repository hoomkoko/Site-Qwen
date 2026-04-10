'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { MapPin, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';

import { Button } from '@/components/ui/button';

// Leaflet must be loaded dynamically to avoid SSR issues
const MapContainer = dynamic(() => import('react-leaflet').then((mod) => mod.MapContainer), {
  ssr: false,
  loading: () => <MapSkeleton />,
});
const TileLayer = dynamic(() => import('react-leaflet').then((mod) => mod.TileLayer), {
  ssr: false,
});
const Marker = dynamic(() => import('react-leaflet').then((mod) => mod.Marker), { ssr: false });
const Popup = dynamic(() => import('react-leaflet').then((mod) => mod.Popup), { ssr: false });
const Polyline = dynamic(() => import('react-leaflet').then((mod) => mod.Polyline), { ssr: false });

// We need to import L after dynamic imports to ensure CSS is loaded
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useMapEvents } from 'react-leaflet';

// Fix default marker icon issue in Next.js
// eslint-disable-next-line @typescript-eslint/no-explicit-any
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

/**
 * Internal hook-based click handler component.
 * Must be used inside MapContainer.
 */
function MapClickHandler({ onClick }: { onClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (e) => {
      onClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function MapSkeleton() {
  return (
    <div className="flex h-64 w-full items-center justify-center rounded-xl border bg-slate-50 text-sm text-slate-500">
      <div className="flex items-center gap-2">
        <MapPin className="size-4" />
        Loading map preview...
      </div>
    </div>
  );
}

export interface MapPinData {
  lat: number;
  lng: number;
  label?: string;
  popupContent?: string;
  color?: string;
}

export interface AdminMapPreviewProps {
  /** Array of pins to display */
  pins: MapPinData[];
  /** Whether to draw a polyline connecting pins in order */
  showRoute?: boolean;
  /** Polyline color */
  routeColor?: string;
  /** Default center if no pins have valid coords */
  defaultCenter?: [number, number];
  /** Default zoom level */
  defaultZoom?: number;
  /** Map container height */
  height?: string;
  /** Whether to show zoom/fullscreen controls */
  showControls?: boolean;
  /** Click handler to add/update pins */
  onMapClick?: (lat: number, lng: number) => void;
}

/** Default Istanbul center */
const DEFAULT_CENTER: [number, number] = [41.0082, 28.9784];

/**
 * A reusable Leaflet map preview component for admin editors.
 *
 * Used in:
 * - Tour itinerary builder (route + stop pins)
 * - Tour meeting info builder (meeting point pins)
 * - Tour option editor (meeting override pins)
 * - Location editor (coordinate preview)
 */
export function AdminMapPreview({
  pins,
  showRoute = false,
  routeColor = '#2563eb',
  defaultCenter = DEFAULT_CENTER,
  defaultZoom = 12,
  height = 'h-64',
  showControls = true,
  onMapClick,
}: AdminMapPreviewProps) {
  const [isClient, setIsClient] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const mapRef = useRef<L.Map | null>(null);

  // Find first valid pin for center
  const firstValidPin = pins.find(
    (pin) =>
      Number.isFinite(pin.lat) && Number.isFinite(pin.lng) && (pin.lat !== 0 || pin.lng !== 0)
  );

  const center: [number, number] = firstValidPin
    ? [firstValidPin.lat, firstValidPin.lng]
    : defaultCenter;

  // Build polyline coordinates
  const routeCoords: [number, number][] = showRoute
    ? pins
        .filter(
          (pin) =>
            Number.isFinite(pin.lat) && Number.isFinite(pin.lng) && (pin.lat !== 0 || pin.lng !== 0)
        )
        .map((pin) => [pin.lat, pin.lng])
    : [];

  // Zoom to fit all pins
  useEffect(() => {
    if (!mapRef.current || pins.length === 0) return;
    const map = mapRef.current;
    const validPins = pins.filter(
      (pin) =>
        Number.isFinite(pin.lat) && Number.isFinite(pin.lng) && (pin.lat !== 0 || pin.lng !== 0)
    );
    if (validPins.length > 1) {
      const bounds = L.latLngBounds(validPins.map((pin) => [pin.lat, pin.lng]));
      map.fitBounds(bounds, { padding: [30, 30] });
    } else if (validPins.length === 1) {
      map.setView([validPins[0].lat, validPins[0].lng], 14);
    }
  }, [pins]);

  // Mark as client-only
  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleZoomIn = () => {
    mapRef.current?.zoomIn();
  };

  const handleZoomOut = () => {
    mapRef.current?.zoomOut();
  };

  const toggleFullscreen = () => {
    setFullscreen((prev) => !prev);
  };

  if (!isClient) return <MapSkeleton />;

  return (
    <div
      className={`relative overflow-hidden rounded-xl border bg-slate-50 ${fullscreen ? 'fixed inset-4 z-50' : ''}`}
      style={{ height: fullscreen ? 'auto' : undefined }}
    >
      <MapContainer
        center={center}
        zoom={defaultZoom}
        scrollWheelZoom={true}
        className={`w-full ${fullscreen ? 'h-full min-h-[500px]' : height} rounded-xl`}
        ref={(map) => {
          mapRef.current = map;
        }}
      >
        {onMapClick && <MapClickHandler onClick={onMapClick} />}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {pins.map((pin, index) => {
          if (
            !Number.isFinite(pin.lat) ||
            !Number.isFinite(pin.lng) ||
            (pin.lat === 0 && pin.lng === 0)
          ) {
            return null;
          }

          const position: [number, number] = [pin.lat, pin.lng];

          return (
            <Marker key={`pin-${index}`} position={position}>
              {pin.label || pin.popupContent ? (
                <Popup>
                  <div className="text-sm">
                    {pin.label && <p className="font-semibold">{pin.label}</p>}
                    {pin.popupContent && (
                      <p className="text-muted-foreground mt-1">{pin.popupContent}</p>
                    )}
                  </div>
                </Popup>
              ) : null}
            </Marker>
          );
        })}

        {showRoute && routeCoords.length > 1 && (
          <Polyline
            positions={routeCoords}
            pathOptions={{
              color: routeColor,
              weight: 3,
              dashArray: '6, 8',
            }}
          />
        )}
      </MapContainer>

      {/* Overlay controls */}
      {showControls && (
        <div className="absolute top-3 right-3 z-[1000] flex flex-col gap-1">
          <Button
            size="icon"
            variant="secondary"
            className="size-8 bg-white shadow-md hover:bg-slate-100"
            onClick={handleZoomIn}
          >
            <ZoomIn className="size-4" />
          </Button>
          <Button
            size="icon"
            variant="secondary"
            className="size-8 bg-white shadow-md hover:bg-slate-100"
            onClick={handleZoomOut}
          >
            <ZoomOut className="size-4" />
          </Button>
          <Button
            size="icon"
            variant="secondary"
            className="size-8 bg-white shadow-md hover:bg-slate-100"
            onClick={toggleFullscreen}
          >
            <Maximize2 className="size-4" />
          </Button>
        </div>
      )}

      {/* Pin count badge */}
      {pins.length > 0 && (
        <div className="absolute bottom-3 left-3 z-[1000] rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-md">
          {pins.length} pin{pins.length > 1 ? 's' : ''}
        </div>
      )}

      {/* Fullscreen exit overlay */}
      {fullscreen && (
        <Button
          size="sm"
          variant="secondary"
          className="absolute right-3 bottom-3 z-[1000] bg-white shadow-md"
          onClick={() => setFullscreen(false)}
        >
          Exit fullscreen
        </Button>
      )}
    </div>
  );
}
