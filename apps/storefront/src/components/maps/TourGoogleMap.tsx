'use client';

import { GoogleMap, InfoWindow, Marker, Polyline } from '@react-google-maps/api';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { GoogleMapsProvider, useGoogleMaps } from './GoogleMapWrapper';

export interface TourMapPin {
  lat: number;
  lng: number;
  title: string;
  info?: string | null;
  glyph?: string;
  color?: string;
}

interface TourGoogleMapProps {
  pins: TourMapPin[];
  showRoute?: boolean;
  routeColor?: string;
  defaultCenter?: google.maps.LatLngLiteral;
  defaultZoom?: number;
  scrollWheelZoom?: boolean;
  onReady?: () => void;
}

const ISTANBUL_CENTER = { lat: 41.0082, lng: 28.9784 } satisfies google.maps.LatLngLiteral;
const CONTAINER_STYLE = { width: '100%', height: '100%', minHeight: '240px' };

function isValidPin(pin: TourMapPin) {
  return Number.isFinite(pin.lat) && Number.isFinite(pin.lng) && (pin.lat !== 0 || pin.lng !== 0);
}

function MapSkeleton() {
  return (
    <div className="flex h-full min-h-[240px] w-full items-center justify-center bg-slate-100 text-sm text-slate-500">
      Loading map...
    </div>
  );
}

function TourGoogleMapCanvas({
  pins,
  showRoute = false,
  routeColor = '#c56161',
  defaultCenter = ISTANBUL_CENTER,
  defaultZoom = 13,
  scrollWheelZoom = false,
  onReady,
}: TourGoogleMapProps) {
  const { isLoaded } = useGoogleMaps();
  const mapRef = useRef<google.maps.Map | null>(null);
  const readyTimerRef = useRef<number | null>(null);
  const [activePinIndex, setActivePinIndex] = useState<number | null>(null);
  const validPins = useMemo(() => pins.filter(isValidPin), [pins]);
  const center = validPins[0] ? { lat: validPins[0].lat, lng: validPins[0].lng } : defaultCenter;
  const routePath = useMemo(
    () => (showRoute ? validPins.map((pin) => ({ lat: pin.lat, lng: pin.lng })) : []),
    [showRoute, validPins]
  );

  const reportReady = useCallback(() => {
    if (readyTimerRef.current) {
      window.clearTimeout(readyTimerRef.current);
    }

    readyTimerRef.current = window.setTimeout(() => {
      readyTimerRef.current = null;
      onReady?.();
    }, 0);
  }, [onReady]);

  const fitMapToPins = useCallback(
    (map: google.maps.Map) => {
      if (validPins.length === 1) {
        map.setCenter({ lat: validPins[0].lat, lng: validPins[0].lng });
        map.setZoom(Math.max(defaultZoom, 14));
      } else if (validPins.length > 1) {
        const bounds = new google.maps.LatLngBounds();
        validPins.forEach((pin) => bounds.extend({ lat: pin.lat, lng: pin.lng }));
        map.fitBounds(bounds, 48);
      } else {
        map.setCenter(defaultCenter);
        map.setZoom(defaultZoom);
      }

      reportReady();
    },
    [defaultCenter, defaultZoom, reportReady, validPins]
  );

  useEffect(() => {
    if (mapRef.current && isLoaded) {
      fitMapToPins(mapRef.current);
    }
  }, [fitMapToPins, isLoaded]);

  useEffect(
    () => () => {
      if (readyTimerRef.current) {
        window.clearTimeout(readyTimerRef.current);
      }
    },
    []
  );

  if (!isLoaded) {
    return <MapSkeleton />;
  }

  return (
    <GoogleMap
      mapContainerStyle={CONTAINER_STYLE}
      center={center}
      zoom={defaultZoom}
      onLoad={(map) => {
        mapRef.current = map;
        fitMapToPins(map);
      }}
      onUnmount={() => {
        mapRef.current = null;
      }}
      options={{
        scrollwheel: scrollWheelZoom,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      }}
    >
      {validPins.map((pin, index) => (
        <Marker
          key={`${pin.lat}-${pin.lng}-${index}`}
          position={{ lat: pin.lat, lng: pin.lng }}
          title={pin.title}
          label={
            pin.glyph
              ? {
                  text: pin.glyph,
                  color: '#fff',
                  fontWeight: '700',
                  fontSize: '13px',
                }
              : undefined
          }
          icon={{
            path: google.maps.SymbolPath.CIRCLE,
            scale: 17,
            fillColor: pin.color ?? '#0f766e',
            fillOpacity: 1,
            strokeColor: '#fff',
            strokeWeight: 3,
          }}
          onClick={() => setActivePinIndex(index)}
        />
      ))}

      {routePath.length > 1 ? (
        <>
          <Polyline
            path={routePath}
            options={{ strokeColor: routeColor, strokeOpacity: 0.12, strokeWeight: 10 }}
          />
          <Polyline
            path={routePath}
            options={{ strokeColor: routeColor, strokeOpacity: 0.85, strokeWeight: 4 }}
          />
        </>
      ) : null}

      {activePinIndex !== null && validPins[activePinIndex] ? (
        <InfoWindow
          position={{ lat: validPins[activePinIndex].lat, lng: validPins[activePinIndex].lng }}
          onCloseClick={() => setActivePinIndex(null)}
        >
          <div className="max-w-[220px]">
            <strong className="text-sm text-slate-900">{validPins[activePinIndex].title}</strong>
            {validPins[activePinIndex].info ? (
              <p className="mt-1 mb-0 text-xs leading-relaxed text-slate-600">
                {validPins[activePinIndex].info}
              </p>
            ) : null}
          </div>
        </InfoWindow>
      ) : null}
    </GoogleMap>
  );
}

export function TourGoogleMap(props: TourGoogleMapProps) {
  return (
    <GoogleMapsProvider>
      <TourGoogleMapCanvas {...props} />
    </GoogleMapsProvider>
  );
}
