'use client';

import { useJsApiLoader } from '@react-google-maps/api';
import { createContext, useContext, type ReactNode } from 'react';

const GOOGLE_MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY ?? '';
const GOOGLE_MAPS_ID = process.env.NEXT_PUBLIC_GOOGLE_MAPS_ID ?? '';
const LIBRARIES: 'marker'[] = ['marker'];

interface GoogleMapsCtx {
  isLoaded: boolean;
  mapId: string;
}

const Ctx = createContext<GoogleMapsCtx>({ isLoaded: false, mapId: '' });

export function useGoogleMaps() {
  return useContext(Ctx);
}

/**
 * Wrap any subtree that needs Google Maps.
 * Loads the JS API once; children read `isLoaded` via the hook.
 */
export function GoogleMapsProvider({ children }: { children: ReactNode }) {
  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: GOOGLE_MAPS_KEY,
    id: 'google-maps-script',
    libraries: LIBRARIES,
  });

  return <Ctx.Provider value={{ isLoaded, mapId: GOOGLE_MAPS_ID }}>{children}</Ctx.Provider>;
}
