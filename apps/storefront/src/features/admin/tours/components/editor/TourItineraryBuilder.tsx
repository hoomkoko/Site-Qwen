import { ArrowDown, ArrowUp, MapPin, Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AdminMapPreview, type MapPinData } from '@/features/admin/shared/components';

export interface TourItineraryStop {
  title: string;
  type: string;
  description: string;
  duration: string;
  lat: number;
  lng: number;
}

const emptyStop = (): TourItineraryStop => ({
  title: '',
  type: 'stop',
  description: '',
  duration: '',
  lat: 0,
  lng: 0,
});

function toNumber(value: string) {
  return value.trim() ? Number(value) || 0 : 0;
}

export function TourItineraryBuilder({
  value,
  onChange,
}: {
  value: TourItineraryStop[];
  onChange: (value: TourItineraryStop[]) => void;
}) {
  const stops = Array.isArray(value) ? value : [];

  const updateStop = (index: number, patch: Partial<TourItineraryStop>) => {
    onChange(stops.map((stop, current) => (current === index ? { ...stop, ...patch } : stop)));
  };

  const removeStop = (index: number) => {
    onChange(stops.filter((_, current) => current !== index));
  };

  const moveStop = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= stops.length) return;

    const next = [...stops];
    [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
    onChange(next);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Label>Itinerary stops</Label>
          <p className="text-muted-foreground text-sm">
            Add each stop with copy, type, duration, and coordinates for the public route map.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={() => onChange([...stops, emptyStop()])}>
          <Plus className="mr-2 size-4" />
          Add stop
        </Button>
      </div>

      {/* Map preview showing all stops */}
      {stops.some((s) => s.lat !== 0 || s.lng !== 0) && (
        <AdminMapPreview
          pins={
            stops
              .filter(
                (s) =>
                  Number.isFinite(s.lat) && Number.isFinite(s.lng) && (s.lat !== 0 || s.lng !== 0)
              )
              .map((s, i) => ({
                lat: s.lat,
                lng: s.lng,
                label: s.title.trim() || `Stop ${i + 1}`,
                popupContent: s.description.trim() || s.type.trim() || '',
              })) as MapPinData[]
          }
          showRoute
          routeColor="#2563eb"
          height="h-56"
        />
      )}

      {stops.length === 0 ? (
        <div className="rounded-xl border border-dashed p-6 text-sm text-slate-500">
          No itinerary stops yet. Add the route in the order guests should experience it.
        </div>
      ) : null}

      <div className="space-y-4">
        {stops.map((stop, index) => {
          const hasCoords =
            Number.isFinite(stop.lat) && Number.isFinite(stop.lng) && stop.lat && stop.lng;
          const mapsHref = hasCoords ? `https://www.google.com/maps?q=${stop.lat},${stop.lng}` : '';

          return (
            <div
              key={`stop-${index}`}
              className="space-y-4 rounded-2xl border bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-700">
                    {index + 1}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {stop.title.trim() || `Stop ${index + 1}`}
                    </p>
                    <p className="text-xs text-slate-500">
                      {stop.type.trim() || 'stop'}
                      {stop.duration.trim() ? ` • ${stop.duration}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => moveStop(index, -1)}
                    disabled={index === 0}
                  >
                    <ArrowUp className="mr-1 size-3.5" />
                    Up
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => moveStop(index, 1)}
                    disabled={index === stops.length - 1}
                  >
                    <ArrowDown className="mr-1 size-3.5" />
                    Down
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => removeStop(index)}
                  >
                    <Trash2 className="mr-1 size-3.5" />
                    Remove
                  </Button>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor={`itinerary-title-${index}`}>Stop title</Label>
                  <Input
                    id={`itinerary-title-${index}`}
                    value={stop.title}
                    onChange={(event) => updateStop(index, { title: event.target.value })}
                    placeholder="Dolmabahce Palace"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`itinerary-type-${index}`}>Stop type</Label>
                  <Input
                    id={`itinerary-type-${index}`}
                    value={stop.type}
                    onChange={(event) => updateStop(index, { type: event.target.value })}
                    placeholder="sightseeing"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`itinerary-duration-${index}`}>Duration label</Label>
                  <Input
                    id={`itinerary-duration-${index}`}
                    value={stop.duration}
                    onChange={(event) => updateStop(index, { duration: event.target.value })}
                    placeholder="20 min"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor={`itinerary-description-${index}`}>Description</Label>
                <Textarea
                  id={`itinerary-description-${index}`}
                  rows={4}
                  value={stop.description}
                  onChange={(event) => updateStop(index, { description: event.target.value })}
                  placeholder="Explain what guests will see or do at this stop."
                />
              </div>

              <div className="grid gap-4 md:grid-cols-[1fr,1fr,auto]">
                <div className="space-y-2">
                  <Label htmlFor={`itinerary-lat-${index}`}>Latitude</Label>
                  <Input
                    id={`itinerary-lat-${index}`}
                    type="number"
                    step="any"
                    value={stop.lat || ''}
                    onChange={(event) => updateStop(index, { lat: toNumber(event.target.value) })}
                    placeholder="41.0337"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`itinerary-lng-${index}`}>Longitude</Label>
                  <Input
                    id={`itinerary-lng-${index}`}
                    type="number"
                    step="any"
                    value={stop.lng || ''}
                    onChange={(event) => updateStop(index, { lng: toNumber(event.target.value) })}
                    placeholder="28.9921"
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
                      Add coordinates to preview the map point.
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
