'use client';

import { Circle, GoogleMap, Marker, Polygon } from '@react-google-maps/api';
import { GoogleMapsProvider, useGoogleMaps } from '@/components/maps/GoogleMapWrapper';
import {
  describePickupGeofence,
  isPointInsidePickupGeofence,
  type GeoPoint,
  type PickupGeofence,
} from '@/lib/geofence';

const mapContainerStyle = { width: '100%', height: '280px' };
const defaultCenter: GeoPoint = { lat: 41.0082, lng: 28.9784 };

interface PickupLocationPickerProps {
  geofence: PickupGeofence;
  address: string;
  point: GeoPoint | null;
  onAddressChange: (value: string) => void;
  onPointChange: (point: GeoPoint) => void;
}

function getCenter(geofence: PickupGeofence): GeoPoint {
  if (geofence.type === 'circle') return geofence.center;

  if (geofence.vertices.length === 0) return defaultCenter;
  const summed = geofence.vertices.reduce(
    (acc, point) => ({ lat: acc.lat + point.lat, lng: acc.lng + point.lng }),
    { lat: 0, lng: 0 }
  );
  return {
    lat: summed.lat / geofence.vertices.length,
    lng: summed.lng / geofence.vertices.length,
  };
}

function PickupLocationPickerInner({
  geofence,
  address,
  point,
  onAddressChange,
  onPointChange,
}: PickupLocationPickerProps) {
  const { isLoaded } = useGoogleMaps();
  const center = getCenter(geofence);
  const insideZone = point ? isPointInsidePickupGeofence(point, geofence) : null;

  return (
    <div className="co-pickup-picker">
      <div className="co-pickup-picker-head">
        <div>
          <strong>Pickup map validation</strong>
          <span>{describePickupGeofence(geofence)}</span>
        </div>
        {insideZone !== null ? (
          <span className="co-pickup-zone-pill" data-state={insideZone ? 'inside' : 'outside'}>
            {insideZone ? 'Inside pickup zone' : 'Outside pickup zone'}
          </span>
        ) : null}
      </div>

      <label className="co-form-group co-form-group--full">
        <span className="co-label">Hotel address</span>
        <input
          className="co-input"
          type="text"
          value={address}
          onChange={(event) => onAddressChange(event.target.value)}
          placeholder="Hotel name, street address, or meeting note"
        />
      </label>

      {isLoaded ? (
        <div className="co-pickup-map">
          <GoogleMap
            mapContainerStyle={mapContainerStyle}
            center={point ?? center}
            zoom={13}
            onClick={(event) => {
              const latLng = event.latLng;
              if (!latLng) return;
              onPointChange({ lat: latLng.lat(), lng: latLng.lng() });
            }}
            options={{
              fullscreenControl: false,
              mapTypeControl: false,
              streetViewControl: false,
            }}
          >
            {geofence.type === 'circle' ? (
              <Circle
                center={geofence.center}
                radius={geofence.radiusMeters}
                options={{
                  fillColor: '#0f766e',
                  fillOpacity: 0.12,
                  strokeColor: '#0f766e',
                  strokeOpacity: 0.75,
                  strokeWeight: 2,
                }}
              />
            ) : (
              <Polygon
                paths={geofence.vertices}
                options={{
                  fillColor: '#0f766e',
                  fillOpacity: 0.12,
                  strokeColor: '#0f766e',
                  strokeOpacity: 0.75,
                  strokeWeight: 2,
                }}
              />
            )}
            {point ? <Marker position={point} title="Selected pickup location" /> : null}
          </GoogleMap>
        </div>
      ) : (
        <div className="co-pickup-map-fallback">
          Map is loading. You can still enter coordinates manually below.
        </div>
      )}

      <div className="co-pickup-coordinates">
        <label>
          <span>Latitude</span>
          <input
            className="co-input"
            type="number"
            step="0.000001"
            value={point?.lat ?? ''}
            onChange={(event) => {
              const lat = Number(event.target.value);
              if (Number.isFinite(lat)) onPointChange({ lat, lng: point?.lng ?? center.lng });
            }}
          />
        </label>
        <label>
          <span>Longitude</span>
          <input
            className="co-input"
            type="number"
            step="0.000001"
            value={point?.lng ?? ''}
            onChange={(event) => {
              const lng = Number(event.target.value);
              if (Number.isFinite(lng)) onPointChange({ lat: point?.lat ?? center.lat, lng });
            }}
          />
        </label>
      </div>

      <p className="co-pickup-hint">
        Select the hotel location on the map. Checkout will continue only if the coordinate is
        inside the SeaLand pickup zone.
      </p>
    </div>
  );
}

export function PickupLocationPicker(props: PickupLocationPickerProps) {
  return (
    <GoogleMapsProvider>
      <PickupLocationPickerInner {...props} />
    </GoogleMapsProvider>
  );
}
