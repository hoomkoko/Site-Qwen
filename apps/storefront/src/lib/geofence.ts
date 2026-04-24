export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface CircleGeofence {
  type: 'circle';
  center: GeoPoint;
  radiusMeters: number;
}

export interface PolygonGeofence {
  type: 'polygon';
  vertices: GeoPoint[];
}

export type PickupGeofence = CircleGeofence | PolygonGeofence;

const EARTH_RADIUS_METERS = 6371008.8;

function toRadians(value: number) {
  return (value * Math.PI) / 180;
}

export function distanceMeters(a: GeoPoint, b: GeoPoint) {
  const latA = toRadians(a.lat);
  const latB = toRadians(b.lat);
  const deltaLat = toRadians(b.lat - a.lat);
  const deltaLng = toRadians(b.lng - a.lng);

  const haversine =
    Math.sin(deltaLat / 2) ** 2 + Math.cos(latA) * Math.cos(latB) * Math.sin(deltaLng / 2) ** 2;

  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

export function pointInCircle(point: GeoPoint, center: GeoPoint, radiusMeters: number) {
  if (radiusMeters < 0) return false;
  return distanceMeters(point, center) <= radiusMeters;
}

export function pointInPolygon(point: GeoPoint, vertices: GeoPoint[]) {
  if (vertices.length < 3) return false;

  let inside = false;
  for (let index = 0, previousIndex = vertices.length - 1; index < vertices.length; index += 1) {
    const current = vertices[index];
    const previous = vertices[previousIndex];
    const intersects =
      current.lng > point.lng !== previous.lng > point.lng &&
      point.lat <
        ((previous.lat - current.lat) * (point.lng - current.lng)) / (previous.lng - current.lng) +
          current.lat;

    if (intersects) inside = !inside;
    previousIndex = index;
  }

  return inside;
}

export function isPointInsidePickupGeofence(point: GeoPoint, geofence: PickupGeofence | null) {
  if (!geofence) return true;

  if (geofence.type === 'circle') {
    return pointInCircle(point, geofence.center, geofence.radiusMeters);
  }

  return pointInPolygon(point, geofence.vertices);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function toFiniteNumber(value: unknown) {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function parsePoint(value: unknown): GeoPoint | null {
  const record = asRecord(value);
  if (!record) return null;

  const lat = toFiniteNumber(record.lat);
  const lng = toFiniteNumber(record.lng);
  if (lat === null || lng === null) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

export function parsePickupGeofence(value: unknown): PickupGeofence | null {
  const raw =
    typeof value === 'string' && value.trim().length > 0
      ? (() => {
          try {
            return JSON.parse(value) as unknown;
          } catch {
            return null;
          }
        })()
      : value;

  const record = asRecord(raw);
  if (!record) return null;

  if (record.type === 'circle') {
    const center = parsePoint(record.center);
    const radiusMeters = toFiniteNumber(record.radiusMeters);
    if (!center || radiusMeters === null || radiusMeters <= 0) return null;
    return { type: 'circle', center, radiusMeters };
  }

  if (record.type === 'polygon' && Array.isArray(record.vertices)) {
    const vertices = record.vertices
      .map((point) => parsePoint(point))
      .filter((point): point is GeoPoint => Boolean(point));
    if (vertices.length < 3) return null;
    return { type: 'polygon', vertices };
  }

  return null;
}

export function getPickupGeofenceFromOptionContent(optionContent: unknown) {
  const content = asRecord(optionContent);
  const operations = asRecord(content?.operations);
  const logistics = asRecord(operations?.logistics);
  return parsePickupGeofence(logistics?.pickupGeofence);
}

export function describePickupGeofence(geofence: PickupGeofence | null) {
  if (!geofence) return null;
  if (geofence.type === 'circle') {
    return `Pickup region: ${Math.round(geofence.radiusMeters)}m radius`;
  }
  return `Pickup region: ${geofence.vertices.length} point polygon`;
}
