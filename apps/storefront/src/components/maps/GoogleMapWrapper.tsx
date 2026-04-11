'use client';

import { useJsApiLoader } from '@react-google-maps/api';
import { createContext, useContext, type ReactNode } from 'react';

const GOOGLE_MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY ?? '';

interface GoogleMapsCtx {
  isLoaded: boolean;
}

const Ctx = createContext<GoogleMapsCtx>({ isLoaded: false });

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
  });

  return <Ctx.Provider value={{ isLoaded }}>{children}</Ctx.Provider>;
}
