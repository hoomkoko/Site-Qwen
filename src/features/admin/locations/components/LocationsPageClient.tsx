'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Download, ExternalLink, Globe, ImageIcon, MapPinned } from 'lucide-react';

import { exportCSV } from '@/components/admin/screens/AdminScreenUtils';
import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AdminDataTable,
  AdminEntityDrawer,
  AdminErrorState,
  AdminFiltersBar,
  AdminLoadingState,
  AdminPageHeader,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { useAdminSearchQuery } from '@/features/admin/shared/hooks/use-admin-search-query';
import { useAdminUrlState } from '@/features/admin/shared/hooks/use-admin-url-state';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useLocationsQuery } from '@/features/admin/locations/queries';
import { locationsApi, type ApiLocation } from '@/lib/api-client';

function emptyDraft() {
  return {
    id: '',
    name: '',
    slug: '',
    country: '',
    image: '',
    latitude: '',
    longitude: '',
    timezone: '',
  };
}

const LOCATION_FILTER_DEFAULTS = {
  country: 'all',
  imageStatus: 'all',
};

export default function LocationsPageClient() {
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null);
  const { filters, setFilters } = useAdminUrlState({ defaults: LOCATION_FILTER_DEFAULTS });
  const [draft, setDraft] = useState(emptyDraft());
  const [isSaving, setIsSaving] = useState(false);
  const searchQuery = useAdminSearchQuery();
  const queryClient = useQueryClient();
  const locationsQuery = useLocationsQuery();
  const { askConfirm, confirmDialog } = useAdminConfirmDialog();

  const refreshLocations = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: adminQueryKeys.locations.all });
  }, [queryClient]);

  const locations = useMemo(() => {
    if (Array.isArray(locationsQuery.data)) {
      return locationsQuery.data;
    }

    return locationsQuery.data?.locations ?? [];
  }, [locationsQuery.data]);

  const selectedLocation = useMemo(
    () => locations.find((location) => location.id === selectedLocationId) ?? null,
    [locations, selectedLocationId]
  );

  useEffect(() => {
    if (!selectedLocation) {
      setDraft(emptyDraft());
      return;
    }

    setDraft({
      id: selectedLocation.id,
      name: selectedLocation.name,
      slug: selectedLocation.slug,
      country: selectedLocation.country || '',
      image: selectedLocation.image || '',
      latitude:
        selectedLocation.latitude !== null && selectedLocation.latitude !== undefined
          ? String(selectedLocation.latitude)
          : '',
      longitude:
        selectedLocation.longitude !== null && selectedLocation.longitude !== undefined
          ? String(selectedLocation.longitude)
          : '',
      timezone: selectedLocation.timezone || '',
    });
  }, [selectedLocation]);

  const countryOptions = useMemo(
    () =>
      Array.from(
        new Set(
          locations
            .map((location) => location.country)
            .filter((value): value is string => Boolean(value))
        )
      ).sort((left, right) => left.localeCompare(right)),
    [locations]
  );

  const filteredLocations = useMemo(() => {
    return locations.filter((location) => {
      if (filters.country !== 'all' && location.country !== filters.country) {
        return false;
      }

      if (filters.imageStatus === 'with-image' && !location.image) {
        return false;
      }

      if (filters.imageStatus === 'missing-image' && location.image) {
        return false;
      }

      if (!searchQuery) {
        return true;
      }

      const loweredQuery = searchQuery.toLowerCase();
      return [location.name, location.slug, location.country]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(loweredQuery));
    });
  }, [filters.country, filters.imageStatus, locations, searchQuery]);

  const saveLocation = useCallback(async () => {
    try {
      setIsSaving(true);
      const payload = {
        name: draft.name.trim(),
        slug: draft.slug.trim(),
        country: draft.country.trim() || undefined,
        image: draft.image.trim() || undefined,
        latitude: draft.latitude.trim() ? Number(draft.latitude) : undefined,
        longitude: draft.longitude.trim() ? Number(draft.longitude) : undefined,
        timezone: draft.timezone.trim() || undefined,
      };

      if (draft.id) {
        await locationsApi.update(draft.id, payload);
        toast('Location updated.', 'success');
      } else {
        await locationsApi.create(payload);
        toast('Location created.', 'success');
      }

      await refreshLocations();
      setSelectedLocationId(null);
    } catch {
      toast('Failed to save location.', 'error');
    } finally {
      setIsSaving(false);
    }
  }, [draft, refreshLocations]);

  const columns = useMemo<ColumnDef<ApiLocation>[]>(
    () => [
      {
        header: 'Location',
        accessorKey: 'name',
        cell: ({ row }) => (
          <div className="flex min-w-[16rem] items-center gap-3">
            {row.original.image ? (
              <div className="relative h-14 w-14 overflow-hidden rounded-2xl border border-slate-200">
                <Image
                  src={row.original.image}
                  alt={row.original.name}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
            ) : null}
            <div className="flex flex-col gap-1">
              <span className="font-semibold text-slate-900">{row.original.name}</span>
              <span className="text-xs text-slate-500">/{row.original.slug}</span>
            </div>
          </div>
        ),
      },
      {
        header: 'Region',
        id: 'country',
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium text-slate-900">
              {row.original.country || 'Not set'}
            </span>
            <span className="text-xs text-slate-500">
              {row.original.timezone || 'Timezone not set'}
            </span>
          </div>
        ),
      },
      {
        header: 'Map data',
        id: 'map-data',
        cell: ({ row }) =>
          row.original.latitude !== null &&
          row.original.latitude !== undefined &&
          row.original.longitude !== null &&
          row.original.longitude !== undefined ? (
            <div className="flex flex-col gap-1 text-xs text-slate-500">
              <span>
                {row.original.latitude.toFixed(4)}, {row.original.longitude.toFixed(4)}
              </span>
              <Badge variant="outline">Coordinates ready</Badge>
            </div>
          ) : (
            <Badge variant="outline">Needs coordinates</Badge>
          ),
      },
      {
        header: 'Linked tours',
        id: 'tours',
        cell: ({ row }) => (
          <Badge variant="secondary">{row.original._count?.tours ?? 0} tours</Badge>
        ),
      },
      {
        header: 'Media',
        id: 'media',
        cell: ({ row }) =>
          row.original.image ? (
            <Badge className="border-green-200 bg-green-50 text-green-700" variant="outline">
              Hero image ready
            </Badge>
          ) : (
            <Badge variant="outline">Needs image</Badge>
          ),
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSelectedLocationId(row.original.id)}
            >
              Open
            </Button>
            <Button size="sm" variant="outline" asChild>
              <Link
                href={`/tours?location=${encodeURIComponent(row.original.slug)}`}
                target="_blank"
              >
                <ExternalLink data-icon="inline-start" />
                Public search
              </Link>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                askConfirm(
                  'Delete location',
                  `Delete ${row.original.name}? Tours using this location may need reassignment.`,
                  async () => {
                    try {
                      await locationsApi.delete(row.original.id);
                      toast('Location deleted.', 'success');
                      await refreshLocations();
                    } catch {
                      toast('Failed to delete location.', 'error');
                    }
                  }
                )
              }
            >
              Delete
            </Button>
          </div>
        ),
      },
    ],
    [askConfirm, refreshLocations]
  );

  if (locationsQuery.isPending) {
    return <AdminLoadingState label="Loading locations..." />;
  }

  if (locationsQuery.error) {
    return (
      <AdminErrorState
        title="Locations unavailable"
        message="The location directory could not be loaded."
        onRetry={() => {
          void refreshLocations();
        }}
      />
    );
  }

  return (
    <>
      <section className="flex flex-col gap-6">
        <AdminPageHeader
          title="Locations"
          description="Maintain the operational location directory that powers tour assignment, public filters, and media coverage."
          meta={
            <>
              <Badge variant="secondary">{locations.length} locations</Badge>
              {searchQuery ? <Badge variant="outline">Search: {searchQuery}</Badge> : null}
            </>
          }
          actions={
            <>
              <Button
                variant="outline"
                onClick={() => {
                  exportCSV(
                    'locations.csv',
                    [
                      'Name',
                      'Slug',
                      'Country',
                      'Timezone',
                      'Latitude',
                      'Longitude',
                      'Linked Tours',
                      'Has Image',
                    ],
                    filteredLocations.map((location) => [
                      location.name,
                      location.slug,
                      location.country || '',
                      location.timezone || '',
                      location.latitude !== null && location.latitude !== undefined
                        ? String(location.latitude)
                        : '',
                      location.longitude !== null && location.longitude !== undefined
                        ? String(location.longitude)
                        : '',
                      String(location._count?.tours ?? 0),
                      location.image ? 'Yes' : 'No',
                    ])
                  );
                }}
              >
                <Download data-icon="inline-start" />
                Export CSV
              </Button>
              <Button
                onClick={() => {
                  setDraft(emptyDraft());
                  setSelectedLocationId('new');
                }}
              >
                <MapPinned data-icon="inline-start" />
                New location
              </Button>
            </>
          }
        />

        <AdminStatsStrip
          items={[
            {
              label: 'Linked tours',
              value: locations.reduce((sum, location) => sum + (location._count?.tours ?? 0), 0),
              icon: Globe,
              hint: 'Tour-to-location assignments currently in the system',
            },
            {
              label: 'Image ready',
              value: locations.filter((location) => Boolean(location.image)).length,
              icon: ImageIcon,
              hint: 'Locations with a hero image ready for admin use',
            },
            {
              label: 'Map ready',
              value: locations.filter(
                (location) =>
                  location.latitude !== null &&
                  location.latitude !== undefined &&
                  location.longitude !== null &&
                  location.longitude !== undefined &&
                  Boolean(location.timezone)
              ).length,
              icon: Globe,
              hint: 'Locations with coordinates and timezone set',
            },
            {
              label: 'Needs attention',
              value: locations.filter(
                (location) => !location.image || !location.country || !location.timezone
              ).length,
              icon: MapPinned,
              hint: 'Locations still missing media, region, or scheduling context',
            },
          ]}
          className="xl:grid-cols-4 2xl:grid-cols-4"
        />

        <AdminFiltersBar>
          <Select value={filters.country} onValueChange={(value) => setFilters({ country: value })}>
            <SelectTrigger className="w-[12rem]">
              <SelectValue placeholder="Country" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All countries</SelectItem>
                {countryOptions.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select
            value={filters.imageStatus}
            onValueChange={(value) => setFilters({ imageStatus: value })}
          >
            <SelectTrigger className="w-[12rem]">
              <SelectValue placeholder="Image status" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="with-image">With image</SelectItem>
                <SelectItem value="missing-image">Missing image</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </AdminFiltersBar>

        <Card>
          <CardContent className="p-0">
            <AdminDataTable
              columns={columns}
              data={filteredLocations}
              emptyMessage="No locations match the current filters."
            />
          </CardContent>
        </Card>
      </section>

      <AdminEntityDrawer
        open={Boolean(selectedLocationId)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedLocationId(null);
          }
        }}
        title={draft.id && draft.id !== 'new' ? draft.name || 'Location detail' : 'New location'}
        description="Keep public slugs clean, capture map context, and make sure each location has a usable hero asset."
        footer={
          <div className="flex w-full items-center justify-between gap-3">
            <Button variant="outline" asChild>
              <Link
                href={`/tours?location=${encodeURIComponent(draft.slug || draft.name)}`}
                target="_blank"
              >
                <ExternalLink data-icon="inline-start" />
                Open public search
              </Link>
            </Button>
            <Button onClick={() => void saveLocation()} disabled={isSaving || !draft.name.trim()}>
              {isSaving ? 'Saving...' : 'Save location'}
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-6">
          {draft.image ? (
            <div className="relative h-52 overflow-hidden rounded-3xl border border-slate-200">
              <Image
                src={draft.image}
                alt={draft.name || 'Location image'}
                fill
                className="object-cover"
                unoptimized
              />
            </div>
          ) : null}

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="location-name">Location name</Label>
              <Input
                id="location-name"
                value={draft.name}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, name: event.target.value }))
                }
                placeholder="Bosphorus"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location-slug">Slug</Label>
              <Input
                id="location-slug"
                value={draft.slug}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, slug: event.target.value }))
                }
                placeholder="bosphorus"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location-country">Country / region</Label>
              <Input
                id="location-country"
                value={draft.country}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, country: event.target.value }))
                }
                placeholder="Turkey"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location-image">Hero image URL</Label>
              <Input
                id="location-image"
                value={draft.image}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, image: event.target.value }))
                }
                placeholder="https://..."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location-timezone">Timezone</Label>
              <Input
                id="location-timezone"
                value={draft.timezone}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, timezone: event.target.value }))
                }
                placeholder="Europe/Istanbul"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location-latitude">Latitude</Label>
              <Input
                id="location-latitude"
                type="number"
                step="0.0001"
                value={draft.latitude}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, latitude: event.target.value }))
                }
                placeholder="41.0082"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location-longitude">Longitude</Label>
              <Input
                id="location-longitude"
                type="number"
                step="0.0001"
                value={draft.longitude}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, longitude: event.target.value }))
                }
                placeholder="28.9784"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-sm font-semibold text-slate-900">Directory readiness</h3>
              <p className="mt-2 text-sm text-slate-600">
                {draft.image
                  ? 'Hero media is set for cards, drawers, and future landing pages.'
                  : 'Add a hero image so this location is ready for richer discovery surfaces.'}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-sm font-semibold text-slate-900">Tour linkage</h3>
              <p className="mt-2 text-sm text-slate-600">
                Linked tours in current record: {selectedLocation?._count?.tours ?? 0}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-sm font-semibold text-slate-900">Map readiness</h3>
              <p className="mt-2 text-sm text-slate-600">
                {draft.latitude && draft.longitude && draft.timezone
                  ? `Coordinates and timezone are ready for scheduling and map previews.`
                  : 'Add coordinates and timezone so this location can support map-driven experiences.'}
              </p>
            </div>
          </div>
        </div>
      </AdminEntityDrawer>
      {confirmDialog}
    </>
  );
}
