import { useEffect, useRef } from 'react';

/* eslint-disable @typescript-eslint/no-explicit-any */

export function useItineraryMap(
  tour: any | null,
  mapRef: React.RefObject<HTMLDivElement | null>,
  setMapLoaded?: (loaded: boolean) => void
) {
  useEffect(() => {
    if (!mapRef.current || typeof window === 'undefined' || !tour) return;
    let mapInstance: any = null;
    if (setMapLoaded) setMapLoaded(false);

    const itinerary: any[] = tour.itinerary?.length > 0 ? tour.itinerary : [
      { title: 'Meeting point', desc: 'Kabatas Iskelesi', type: 'pin-start', duration: '15 min before', coords: [41.0337, 28.9921] },
      { title: 'Tour Experience', desc: 'Enjoy the beautiful sights of Istanbul', duration: '2 hours', coords: [41.0450, 29.0150] },
      { title: 'Return', desc: 'Back to original meeting point', type: 'pin-start', duration: 'End of tour', coords: [41.0337, 28.9921] },
    ];

    const loadMap = async () => {
      const L = (await import('leaflet')).default;
      // @ts-expect-error -- leaflet CSS import
      await import('leaflet/dist/leaflet.css');
      if (!mapRef.current) return;

      const points = itinerary.filter((i: any) => i.coords).map((i: any) => i.coords);
      if (points.length === 0) return;

      mapInstance = L.map(mapRef.current as HTMLElement, { scrollWheelZoom: false, zoomControl: true, attributionControl: false });
      L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png').addTo(mapInstance);

      const usedCoords: Record<string, number> = {};
      itinerary.forEach((item: any, idx: number) => {
        if (!item.coords) return;
        let lat = item.coords[0], lng = item.coords[1];
        const key = `${lat.toFixed(6)},${lng.toFixed(6)}`;
        if (usedCoords[key]) { lat += 0.00015 * usedCoords[key]; lng += 0.00015 * usedCoords[key]; usedCoords[key]++; } else usedCoords[key] = 1;

        const isStart = item.type === 'pin-start' || idx === 0;
        const color = isStart ? '#ff5a5f' : '#c56161';
        const icon = L.divIcon({
          className: 'custom-map-marker',
          html: `<div style=\"background:${color};width:32px;height:32px;border-radius:50%;border:3px solid white;box-shadow:0 10px 20px rgba(0,0,0,.15);display:flex;align-items:center;justify-content:center;color:white;font-weight:700;font-size:13px\">${idx + 1}</div>`,
          iconSize: [32, 32], iconAnchor: [16, 16],
        });
        L.marker([lat, lng], { icon }).addTo(mapInstance).bindPopup(
          `<strong>${idx + 1}. ${item.title || 'Stop'}</strong><br><span style=\"color:#666\">${item.desc || item.description || ''}</span>`
        );
      });

      const bounds = L.latLngBounds(points);
      L.polyline(points, { color: '#c56161', weight: 10, opacity: 0.1, lineCap: 'round' }).addTo(mapInstance);
      L.polyline(points, { color: '#c56161', weight: 4,  opacity: 0.8, lineCap: 'round', lineJoin: 'round' }).addTo(mapInstance);
      mapInstance.fitBounds(bounds, { padding: [50, 50] });
      if (setMapLoaded) setMapLoaded(true);
    };

    loadMap();
    return () => { if (mapInstance) { mapInstance.remove(); mapInstance = null; } if (setMapLoaded) setMapLoaded(false); };
  }, [tour, mapRef, setMapLoaded]);
}

export function useMeetingMap(tour: any | null, meetingMapRef: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    if (!meetingMapRef.current || typeof window === 'undefined' || !tour) return;
    let mapInstance: any = null;

    const loadMap = async () => {
      const L = (await import('leaflet')).default;
      if (!meetingMapRef.current) return;
      const meetingPoints = (tour.meetingInfo?.meetingPoints || []).filter((mp: any) => mp.lat && mp.lng);
      if (meetingPoints.length === 0) return;

      mapInstance = L.map(meetingMapRef.current as HTMLElement, { scrollWheelZoom: false, zoomControl: true, attributionControl: false });
      L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png').addTo(mapInstance);

      const bounds = L.latLngBounds(meetingPoints.map((mp: any) => [mp.lat, mp.lng]));
      meetingPoints.forEach((mp: any) => {
        const icon = L.divIcon({
          className: 'custom-map-marker',
          html: `<div style="background:#0f766e;width:32px;height:32px;border-radius:50%;border:3px solid white;box-shadow:0 10px 20px rgba(0,0,0,.15);display:flex;align-items:center;justify-content:center;color:white"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg></div>`,
          iconSize: [32, 32], iconAnchor: [16, 16],
        });
        L.marker([mp.lat, mp.lng], { icon }).addTo(mapInstance).bindPopup(`<strong>${mp.address || 'Meeting Point'}</strong>`);
      });
      mapInstance.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    };

    loadMap();
    return () => { if (mapInstance) { mapInstance.remove(); mapInstance = null; } };
  }, [tour, meetingMapRef]);
}

import React from 'react';
