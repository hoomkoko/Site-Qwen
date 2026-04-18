'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface GoogleMapsPickerProps {
  lat: string;
  lng: string;
  address: string;
  onLocationChange: (location: { lat: string; lng: string; address: string }) => void;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    google?: any;
    initGoogleMapsPicker?: () => void;
  }
}

let scriptLoadPromise: Promise<void> | null = null;

function loadGoogleMapsScript(apiKey: string): Promise<void> {
  if (scriptLoadPromise) return scriptLoadPromise;

  if (window.google?.maps) {
    scriptLoadPromise = Promise.resolve();
    return scriptLoadPromise;
  }

  scriptLoadPromise = new Promise<void>((resolve, reject) => {
    window.initGoogleMapsPicker = () => {
      resolve();
      delete window.initGoogleMapsPicker;
    };

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&callback=initGoogleMapsPicker&libraries=places`;
    script.async = true;
    script.defer = true;
    script.onerror = () => {
      scriptLoadPromise = null;
      reject(new Error('Failed to load Google Maps'));
    };
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

function gmaps(): any {
  return window.google?.maps;
}

export function GoogleMapsPicker({ lat, lng, address, onLocationChange }: GoogleMapsPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [mapReady, setMapReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY ?? '';

  const reverseGeocode = useCallback(
    (latLng: any) => {
      const geocoder = new (gmaps().Geocoder)();
      geocoder.geocode({ location: latLng }, (results: any[] | null, status: string) => {
        if (status === 'OK' && results?.[0]) {
          onLocationChange({
            lat: latLng.lat().toFixed(6),
            lng: latLng.lng().toFixed(6),
            address: results[0].formatted_address,
          });
        } else {
          onLocationChange({
            lat: latLng.lat().toFixed(6),
            lng: latLng.lng().toFixed(6),
            address,
          });
        }
      });
    },
    [address, onLocationChange]
  );

  useEffect(() => {
    if (!apiKey) {
      setLoadError('Google Maps API key is not configured.');
      return;
    }

    let cancelled = false;

    loadGoogleMapsScript(apiKey)
      .then(() => {
        if (!cancelled) setMapReady(true);
      })
      .catch(() => {
        if (!cancelled) setLoadError('Failed to load Google Maps.');
      });

    return () => {
      cancelled = true;
    };
  }, [apiKey]);

  useEffect(() => {
    if (!mapReady || !mapContainerRef.current || mapRef.current) return;

    const maps = gmaps();
    if (!maps) return;

    const initialLat = parseFloat(lat) || 41.0082;
    const initialLng = parseFloat(lng) || 28.9784;

    const map = new maps.Map(mapContainerRef.current, {
      center: { lat: initialLat, lng: initialLng },
      zoom: lat && lng ? 15 : 12,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
    });

    const marker = new maps.Marker({
      position: { lat: initialLat, lng: initialLng },
      map,
      draggable: true,
      title: 'Meeting point',
    });

    if (!lat && !lng) {
      marker.setVisible(false);
    }

    map.addListener('click', (event: any) => {
      if (!event.latLng) return;
      marker.setPosition(event.latLng);
      marker.setVisible(true);
      reverseGeocode(event.latLng);
    });

    marker.addListener('dragend', () => {
      const position = marker.getPosition();
      if (!position) return;
      reverseGeocode(position);
    });

    if (searchInputRef.current) {
      const autocomplete = new maps.places.Autocomplete(searchInputRef.current, {
        types: ['geocode', 'establishment'],
      });
      autocomplete.bindTo('bounds', map);
      autocomplete.addListener('place_changed', () => {
        const place = autocomplete.getPlace();
        if (!place.geometry?.location) return;

        map.setCenter(place.geometry.location);
        map.setZoom(16);
        marker.setPosition(place.geometry.location);
        marker.setVisible(true);

        onLocationChange({
          lat: place.geometry.location.lat().toFixed(6),
          lng: place.geometry.location.lng().toFixed(6),
          address: place.formatted_address || place.name || address,
        });
      });
    }

    mapRef.current = map;
    markerRef.current = marker;
  }, [mapReady, lat, lng, address, onLocationChange, reverseGeocode]);

  if (loadError) {
    return <p className="form-alert form-alert-error">{loadError}</p>;
  }

  return (
    <div className="gmp-picker">
      <input
        ref={searchInputRef}
        type="text"
        className="gmp-search-input"
        placeholder="Search for a place..."
        autoComplete="off"
      />
      <div
        ref={mapContainerRef}
        className="gmp-map-container"
        style={{ width: '100%', height: 350, borderRadius: 8, border: '1px solid var(--border)' }}
      />
      <p className="gmp-hint">Click on the map or search to select the meeting point location.</p>
    </div>
  );
}
