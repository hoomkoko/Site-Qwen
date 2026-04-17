'use client';

import { useEffect, useRef } from 'react';

interface AdvancedMarkerProps {
  map: google.maps.Map | null;
  position: google.maps.LatLngLiteral;
  title?: string;
  onClick?: () => void;
  /** PinElement configuration for styled pins */
  pin?: {
    background?: string;
    borderColor?: string;
    glyphColor?: string;
    glyph?: string | Element;
    scale?: number;
  };
}

/**
 * Imperative AdvancedMarkerElement wrapper.
 * Requires `libraries: ['marker']` in useJsApiLoader and a mapId on the GoogleMap.
 * Falls back to legacy google.maps.Marker if AdvancedMarkerElement is unavailable.
 */
export function AdvancedMarker({ map, position, title, onClick, pin }: AdvancedMarkerProps) {
  const markerRef = useRef<google.maps.marker.AdvancedMarkerElement | google.maps.Marker | null>(
    null
  );
  const listenerRef = useRef<google.maps.MapsEventListener | null>(null);

  useEffect(() => {
    if (!map) return;

    const AME = google.maps.marker?.AdvancedMarkerElement;

    if (AME) {
      let content: HTMLElement | undefined;
      if (pin) {
        const pinEl = new google.maps.marker.PinElement({
          background: pin.background,
          borderColor: pin.borderColor,
          glyphColor: pin.glyphColor,
          glyph: pin.glyph,
          scale: pin.scale ?? 1,
        });
        content = pinEl.element;
      }

      const marker = new AME({ map, position, title, content });
      markerRef.current = marker;
      if (onClick) {
        listenerRef.current = marker.addListener('click', onClick);
      }
    } else {
      // Fallback to legacy Marker if AdvancedMarkerElement not available
      const marker = new google.maps.Marker({ map, position, title });
      markerRef.current = marker;
      if (onClick) {
        listenerRef.current = marker.addListener('click', onClick);
      }
    }

    return () => {
      if (listenerRef.current) {
        google.maps.event.removeListener(listenerRef.current);
        listenerRef.current = null;
      }
      if (markerRef.current) {
        if (markerRef.current instanceof google.maps.Marker) {
          markerRef.current.setMap(null);
        } else {
          (markerRef.current as google.maps.marker.AdvancedMarkerElement).map = null;
        }
        markerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, position.lat, position.lng, title, onClick, pin?.background, pin?.glyph, pin?.scale]);

  return null;
}
