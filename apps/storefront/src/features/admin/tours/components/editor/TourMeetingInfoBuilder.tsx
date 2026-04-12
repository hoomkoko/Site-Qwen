import { ArrowDown, ArrowUp, MapPin, Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { AdminMapPreview, type MapPinData } from '@/features/admin/shared/components';

export interface TourMeetingPoint {
  address: string;
  instructions: string;
  lat: number;
  lng: number;
  mapUrl?: string;
}

export interface TourMeetingInfo {
  meetingType: 'MEET_AT_POINT' | 'PICKUP_ONLY' | 'MEET_OR_PICKUP';
  pickupGeneralAreas: boolean;
  pickupSpecificLocs: string[];
  allowCustomPickup: boolean;
  pickupStartValue: number;
  pickupStartUnit: 'minutes' | 'hours';
  pickupDetails: string;
  meetingPoints: TourMeetingPoint[];
  endAtMeetingPoint: boolean;
}

const defaultMeetingPoint = (): TourMeetingPoint => ({
  address: '',
  instructions: '',
  lat: 0,
  lng: 0,
  mapUrl: '',
});

const defaultMeetingInfo = (): TourMeetingInfo => ({
  meetingType: 'PICKUP_ONLY',
  pickupGeneralAreas: false,
  pickupSpecificLocs: [],
  allowCustomPickup: false,
  pickupStartValue: 0,
  pickupStartUnit: 'minutes',
  pickupDetails: '',
  meetingPoints: [],
  endAtMeetingPoint: true,
});

function toNumber(value: string) {
  return value.trim() ? Number(value) || 0 : 0;
}

function linesToList(value: string) {
  return value
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function TourMeetingInfoBuilder({
  value,
  onChange,
}: {
  value: TourMeetingInfo | undefined;
  onChange: (value: TourMeetingInfo) => void;
}) {
  const meetingInfo = value ?? defaultMeetingInfo();
  const meetingPoints = Array.isArray(meetingInfo.meetingPoints) ? meetingInfo.meetingPoints : [];

  const updateMeetingInfo = (patch: Partial<TourMeetingInfo>) => {
    onChange({ ...meetingInfo, ...patch });
  };

  const updateMeetingPoint = (index: number, patch: Partial<TourMeetingPoint>) => {
    updateMeetingInfo({
      meetingPoints: meetingPoints.map((point, current) =>
        current === index ? { ...point, ...patch } : point
      ),
    });
  };

  const moveMeetingPoint = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= meetingPoints.length) return;

    const next = [...meetingPoints];
    [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
    updateMeetingInfo({ meetingPoints: next });
  };

  const removeMeetingPoint = (index: number) => {
    updateMeetingInfo({
      meetingPoints: meetingPoints.filter((_, current) => current !== index),
    });
  };

  return (
    <div className="space-y-5">
      {/* Map preview showing meeting points */}
      {meetingPoints.some((p) => p.lat !== 0 || p.lng !== 0) && (
        <AdminMapPreview
          pins={
            meetingPoints
              .filter(
                (p) =>
                  Number.isFinite(p.lat) && Number.isFinite(p.lng) && (p.lat !== 0 || p.lng !== 0)
              )
              .map((p, i) => ({
                lat: p.lat,
                lng: p.lng,
                label: p.address.trim() || `Meeting point ${i + 1}`,
                popupContent: p.instructions.trim() || '',
              })) as MapPinData[]
          }
          height="h-48"
        />
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="tour-meeting-type">Meeting type</Label>
          <Select
            value={meetingInfo.meetingType}
            onValueChange={(value) =>
              updateMeetingInfo({ meetingType: value as TourMeetingInfo['meetingType'] })
            }
          >
            <SelectTrigger id="tour-meeting-type">
              <SelectValue placeholder="Select meeting type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="MEET_AT_POINT">Meet at point</SelectItem>
              <SelectItem value="PICKUP_ONLY">Pickup only</SelectItem>
              <SelectItem value="MEET_OR_PICKUP">Meet or pickup</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="tour-pickup-details">Pickup details</Label>
          <Textarea
            id="tour-pickup-details"
            rows={3}
            value={meetingInfo.pickupDetails}
            onChange={(event) => updateMeetingInfo({ pickupDetails: event.target.value })}
            placeholder="Hotel areas, arrival timing, and contact instructions."
          />
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <label className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm text-slate-700">
          <span>Pickup across general areas</span>
          <Switch
            checked={meetingInfo.pickupGeneralAreas}
            onCheckedChange={(checked) =>
              updateMeetingInfo({ pickupGeneralAreas: Boolean(checked) })
            }
          />
        </label>
        <label className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm text-slate-700">
          <span>Allow custom pickup requests</span>
          <Switch
            checked={meetingInfo.allowCustomPickup}
            onCheckedChange={(checked) =>
              updateMeetingInfo({ allowCustomPickup: Boolean(checked) })
            }
          />
        </label>
        <label className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm text-slate-700">
          <span>End at meeting point</span>
          <Switch
            checked={meetingInfo.endAtMeetingPoint}
            onCheckedChange={(checked) =>
              updateMeetingInfo({ endAtMeetingPoint: Boolean(checked) })
            }
          />
        </label>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr,180px,1fr]">
        <div className="space-y-2">
          <Label htmlFor="tour-pickup-locations">Specific pickup locations</Label>
          <Textarea
            id="tour-pickup-locations"
            rows={4}
            value={meetingInfo.pickupSpecificLocs.join('\n')}
            onChange={(event) =>
              updateMeetingInfo({ pickupSpecificLocs: linesToList(event.target.value) })
            }
            placeholder="One location or hotel area per line"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tour-pickup-start-value">Pickup starts</Label>
          <Input
            id="tour-pickup-start-value"
            type="number"
            min="0"
            value={meetingInfo.pickupStartValue || ''}
            onChange={(event) =>
              updateMeetingInfo({ pickupStartValue: toNumber(event.target.value) })
            }
            placeholder="30"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tour-pickup-start-unit">Pickup unit</Label>
          <Select
            value={meetingInfo.pickupStartUnit}
            onValueChange={(value) =>
              updateMeetingInfo({
                pickupStartUnit: value as TourMeetingInfo['pickupStartUnit'],
              })
            }
          >
            <SelectTrigger id="tour-pickup-start-unit">
              <SelectValue placeholder="Select pickup unit" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="minutes">Minutes before</SelectItem>
              <SelectItem value="hours">Hours before</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Label>Meeting points</Label>
            <p className="text-muted-foreground text-sm">
              Add each public meeting point with full directions and coordinates for the meeting
              map.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              updateMeetingInfo({ meetingPoints: [...meetingPoints, defaultMeetingPoint()] })
            }
          >
            <Plus className="mr-2 size-4" />
            Add meeting point
          </Button>
        </div>

        {meetingPoints.length === 0 ? (
          <div className="rounded-xl border border-dashed p-6 text-sm text-slate-500">
            No meeting points yet. Add at least one public meeting location or rely entirely on
            pickup.
          </div>
        ) : null}

        {meetingPoints.map((point, index) => {
          const mapsHref =
            point.mapUrl?.trim() ||
            (point.lat && point.lng
              ? `https://www.google.com/maps?q=${point.lat},${point.lng}`
              : '');

          return (
            <div
              key={`meeting-point-${index}`}
              className="space-y-4 rounded-2xl border bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {point.address.trim() || `Meeting point ${index + 1}`}
                  </p>
                  <p className="text-xs text-slate-500">
                    {point.instructions.trim() || 'Add arrival instructions for guests.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => moveMeetingPoint(index, -1)}
                    disabled={index === 0}
                  >
                    <ArrowUp className="mr-1 size-3.5" />
                    Up
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => moveMeetingPoint(index, 1)}
                    disabled={index === meetingPoints.length - 1}
                  >
                    <ArrowDown className="mr-1 size-3.5" />
                    Down
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => removeMeetingPoint(index)}
                  >
                    <Trash2 className="mr-1 size-3.5" />
                    Remove
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor={`meeting-address-${index}`}>Address</Label>
                <Input
                  id={`meeting-address-${index}`}
                  value={point.address}
                  onChange={(event) => updateMeetingPoint(index, { address: event.target.value })}
                  placeholder="Kabatas Pier, Beyoglu, Istanbul"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor={`meeting-instructions-${index}`}>Instructions</Label>
                <Textarea
                  id={`meeting-instructions-${index}`}
                  rows={3}
                  value={point.instructions}
                  onChange={(event) =>
                    updateMeetingPoint(index, { instructions: event.target.value })
                  }
                  placeholder="Meet beside the ferry turnstiles 15 minutes before departure."
                />
              </div>

              <div className="grid gap-4 lg:grid-cols-[1fr,1fr,1.4fr,auto]">
                <div className="space-y-2">
                  <Label htmlFor={`meeting-lat-${index}`}>Latitude</Label>
                  <Input
                    id={`meeting-lat-${index}`}
                    type="number"
                    step="any"
                    value={point.lat || ''}
                    onChange={(event) =>
                      updateMeetingPoint(index, { lat: toNumber(event.target.value) })
                    }
                    placeholder="41.0337"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`meeting-lng-${index}`}>Longitude</Label>
                  <Input
                    id={`meeting-lng-${index}`}
                    type="number"
                    step="any"
                    value={point.lng || ''}
                    onChange={(event) =>
                      updateMeetingPoint(index, { lng: toNumber(event.target.value) })
                    }
                    placeholder="28.9921"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`meeting-map-url-${index}`}>Map URL override</Label>
                  <Input
                    id={`meeting-map-url-${index}`}
                    value={point.mapUrl ?? ''}
                    onChange={(event) => updateMeetingPoint(index, { mapUrl: event.target.value })}
                    placeholder="https://maps.google.com/..."
                  />
                </div>
                <div className="flex items-end">
                  {mapsHref ? (
                    <a
                      href={mapsHref}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-10 items-center gap-2 rounded-md border px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      <MapPin className="size-4" />
                      Open map
                    </a>
                  ) : (
                    <div className="text-xs text-slate-500">
                      Add coordinates or a map URL to preview.
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
