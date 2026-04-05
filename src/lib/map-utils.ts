/* ─── Map Utilities ──────────────────────────────────────────────────────────
 *  Normalized coordinate handling for itinerary & meeting-point data.
 *  Supports both legacy `{ coords: [lat, lng] }` and current `{ lat, lng }`.
 * ──────────────────────────────────────────────────────────────────────────── */

export const DEFAULT_CENTER = { lat: 41.0337, lng: 28.9921 }; // Kabataş, Istanbul

export interface NormalizedItineraryStop {
  title: string;
  type?: string;
  description?: string;
  info?: string;
  duration?: string;
  lat: number;
  lng: number;
}

export interface NormalizedMeetingPoint {
  address: string;
  instructions?: string;
  lat: number;
  lng: number;
  mapUrl?: string;
}

/**
 * Normalise an itinerary array coming from the DB.
 * Handles both `{ lat, lng }` and legacy `{ coords: [lat, lng] }` formats.
 * Returns only stops that have valid coordinates.
 */
export function normalizeItinerary(raw: unknown): NormalizedItineraryStop[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item: Record<string, unknown>) => {
      let lat: number | undefined;
      let lng: number | undefined;

      if (typeof item.lat === 'number' && typeof item.lng === 'number') {
        lat = item.lat;
        lng = item.lng;
      } else if (Array.isArray(item.coords) && item.coords.length >= 2) {
        lat = Number(item.coords[0]);
        lng = Number(item.coords[1]);
      }

      if (lat == null || lng == null || isNaN(lat) || isNaN(lng)) return null;

      return {
        title: String(item.title ?? item.name ?? 'Stop'),
        type: item.type != null ? String(item.type) : undefined,
        description: String(item.description ?? item.desc ?? ''),
        info: item.info != null ? String(item.info) : undefined,
        duration: item.duration != null ? String(item.duration) : undefined,
        lat,
        lng,
      };
    })
    .filter(Boolean) as NormalizedItineraryStop[];
}

/**
 * Normalise meeting-point array from `tour.meetingInfo.meetingPoints`.
 * Returns only points with valid lat/lng.
 */
export function normalizeMeetingPoints(raw: unknown): NormalizedMeetingPoint[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .filter(
      (mp: Record<string, unknown>) =>
        typeof mp.lat === 'number' &&
        typeof mp.lng === 'number' &&
        !isNaN(mp.lat) &&
        !isNaN(mp.lng),
    )
    .map((mp: Record<string, unknown>) => ({
      address: String(mp.address ?? 'Meeting Point'),
      instructions: mp.instructions != null ? String(mp.instructions) : undefined,
      lat: mp.lat as number,
      lng: mp.lng as number,
      mapUrl: mp.mapUrl != null ? String(mp.mapUrl) : undefined,
    }));
}
