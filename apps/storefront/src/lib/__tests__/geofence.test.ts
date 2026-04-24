import { describe, expect, it } from 'vitest';

import { isPointInsidePickupGeofence, pointInCircle, pointInPolygon } from '@/lib/geofence';

describe('pickup geofence helpers', () => {
  it('detects points inside and outside a circle radius', () => {
    const center = { lat: 41.0082, lng: 28.9784 };

    expect(pointInCircle({ lat: 41.00825, lng: 28.97845 }, center, 20)).toBe(true);
    expect(pointInCircle({ lat: 41.0182, lng: 28.9784 }, center, 20)).toBe(false);
  });

  it('detects points inside and outside a polygon', () => {
    const polygon = [
      { lat: 41.0, lng: 28.9 },
      { lat: 41.0, lng: 29.0 },
      { lat: 41.1, lng: 29.0 },
      { lat: 41.1, lng: 28.9 },
    ];

    expect(pointInPolygon({ lat: 41.05, lng: 28.95 }, polygon)).toBe(true);
    expect(pointInPolygon({ lat: 41.2, lng: 28.95 }, polygon)).toBe(false);
  });

  it('treats missing geofence as no checkout block', () => {
    expect(isPointInsidePickupGeofence({ lat: 41.1, lng: 29.1 }, null)).toBe(true);
  });
});
