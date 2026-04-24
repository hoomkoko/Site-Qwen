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
