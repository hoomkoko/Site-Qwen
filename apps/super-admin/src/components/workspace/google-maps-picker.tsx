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
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&callback=initGoogleMapsPicker`;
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
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY ?? '';
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [mapReady, setMapReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(
    apiKey ? null : 'Google Maps API key is not configured.'
  );
  const [searchQuery, setSearchQuery] = useState(address);

  // Keep search input in sync when address is updated externally (e.g. map click)
  const prevAddress = useRef(address);
  useEffect(() => {
    if (address !== prevAddress.current) {
      prevAddress.current = address;
      const frame = window.requestAnimationFrame(() => {
        setSearchQuery(address);
      });

      return () => window.cancelAnimationFrame(frame);
    }
  }, [address]);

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

    mapRef.current = map;
    markerRef.current = marker;
  }, [mapReady, lat, lng, address, onLocationChange, reverseGeocode]);

  const handleSearch = useCallback(() => {
    const maps = gmaps();
    if (!maps || !searchQuery.trim()) return;

    const geocoder = new maps.Geocoder();
    geocoder.geocode({ address: searchQuery.trim() }, (results: any[] | null, status: string) => {
      if (status === 'OK' && results?.[0]?.geometry?.location) {
        const loc = results[0].geometry.location;
        const map = mapRef.current;
        const marker = markerRef.current;

        if (map) {
          map.setCenter(loc);
          map.setZoom(16);
        }
        if (marker) {
          marker.setPosition(loc);
          marker.setVisible(true);
        }

        const resolvedAddress = results[0].formatted_address || searchQuery;
        setSearchQuery(resolvedAddress);
        prevAddress.current = resolvedAddress;

        onLocationChange({
          lat: loc.lat().toFixed(6),
          lng: loc.lng().toFixed(6),
          address: resolvedAddress,
        });
      }
    });
  }, [searchQuery, onLocationChange]);

  if (loadError) {
    return <p className="form-alert form-alert-error">{loadError}</p>;
  }

  return (
    <div className="gmp-picker">
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          ref={searchInputRef}
          type="text"
          className="gmp-search-input"
          style={{ flex: 1 }}
          placeholder="Search for a place..."
          autoComplete="off"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSearch();
            }
          }}
        />
        <button
          type="button"
          className="control-primary-link"
          onClick={handleSearch}
          disabled={!searchQuery.trim()}
          style={{ whiteSpace: 'nowrap' }}
        >
          Search
        </button>
      </div>
      <div
        ref={mapContainerRef}
        className="gmp-map-container"
        style={{ width: '100%', height: 350, borderRadius: 8, border: '1px solid var(--border)' }}
      />
      <p className="gmp-hint">Click on the map or search to select the meeting point location.</p>
    </div>
  );
}
