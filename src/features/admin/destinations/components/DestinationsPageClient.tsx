'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Compass, Download, ExternalLink, Globe2, MapPinned, PencilLine } from 'lucide-react';

import { exportCSV } from '@/components/admin/screens/AdminScreenUtils';
import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  AdminDataTable,
  AdminEntityDrawer,
  AdminErrorState,
  AdminFiltersBar,
  AdminLoadingState,
  AdminPageHeader,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import { useDestinationsPageQueries } from '@/features/admin/destinations/queries';
import { useHomepageQuery } from '@/features/admin/homepage/queries';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { useAdminSearchQuery } from '@/features/admin/shared/hooks/use-admin-search-query';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { destinationsApi, type ApiDestination } from '@/lib/api-client';

function slugifyDestinationName(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function getExperienceCount(destination: ApiDestination) {
  if (typeof destination.tourCount === 'number') {
    return destination.tourCount;
  }

  if (typeof destination.tourCount === 'string') {
    const parsed = Number(destination.tourCount);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

function getHomepageSlot(destinationId: string, homepageDestinationIds: string[]) {
  const index = homepageDestinationIds.indexOf(destinationId);
  return index === -1 ? null : index + 1;
}

const EMPTY_DRAFT = {
  id: '',
  name: '',
  image: '',
  tourCount: '',
  langKey: '',
  orderIndex: '0',
};

export default function DestinationsPageClient() {
  const [homepageFilter, setHomepageFilter] = useState<'all' | 'homepage' | 'backlog'>('all');
  const [selectedDestinationId, setSelectedDestinationId] = useState<string | null>(null);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [isSaving, setIsSaving] = useState(false);
  const searchQuery = useAdminSearchQuery();
  const queryClient = useQueryClient();
  const { askConfirm, confirmDialog } = useAdminConfirmDialog();
  const { destinationsQuery } = useDestinationsPageQueries();
  const homepageQuery = useHomepageQuery();

  const refreshDestinations = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.destinations.all }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.homepage.all }),
    ]);
  }, [queryClient]);

  const destinations = useMemo(
    () => destinationsQuery.data?.destinations ?? [],
    [destinationsQuery.data?.destinations]
  );
  const homepageDestinationIds = useMemo(
    () => homepageQuery.data?.destinations.map((destination) => destination.id) ?? [],
    [homepageQuery.data?.destinations]
  );
  const homepageVisibilityMap = useMemo(
    () =>
      new Map(
        (homepageQuery.data?.destinations ?? []).map((destination) => [
          destination.id,
          destination.isVisible !== false,
        ])
      ),
    [homepageQuery.data?.destinations]
  );

  const filteredDestinations = useMemo(() => {
    return destinations.filter((destination) => {
      const isOnHomepage = homepageDestinationIds.includes(destination.id);
      if (homepageFilter === 'homepage' && !isOnHomepage) {
        return false;
      }

      if (homepageFilter === 'backlog' && isOnHomepage) {
        return false;
      }

      if (!searchQuery) {
        return true;
      }

      const loweredQuery = searchQuery.toLowerCase();
      return [destination.name, destination.langKey]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(loweredQuery));
    });
  }, [destinations, homepageDestinationIds, homepageFilter, searchQuery]);

  const selectedDestination = useMemo(
    () => destinations.find((destination) => destination.id === selectedDestinationId) ?? null,
    [destinations, selectedDestinationId]
  );

  useEffect(() => {
    if (!selectedDestination) {
      setDraft(EMPTY_DRAFT);
      return;
    }

    setDraft({
      id: selectedDestination.id,
      name: selectedDestination.name,
      image: selectedDestination.image || '',
      tourCount: String(selectedDestination.tourCount ?? ''),
      langKey: selectedDestination.langKey || '',
      orderIndex: String(selectedDestination.orderIndex ?? 0),
    });
  }, [selectedDestination]);

  const saveDestination = useCallback(async () => {
    try {
      setIsSaving(true);
      const payload = {
        name: draft.name.trim(),
        image: draft.image.trim() || null,
        tourCount: draft.tourCount.trim() || null,
        langKey: draft.langKey.trim() || null,
        orderIndex: Number(draft.orderIndex || '0'),
      };

      if (draft.id) {
        await destinationsApi.update(draft.id, payload);
        toast('Destination updated.', 'success');
      } else {
        await destinationsApi.create(payload);
        toast('Destination created.', 'success');
      }

      await refreshDestinations();
      setSelectedDestinationId(null);
    } catch {
      toast('Failed to save destination.', 'error');
    } finally {
      setIsSaving(false);
    }
  }, [draft, refreshDestinations]);

  const updateOrder = useCallback(
    async (destination: ApiDestination, direction: -1 | 1) => {
      try {
        await destinationsApi.update(destination.id, {
          orderIndex: Math.max(0, (destination.orderIndex ?? 0) + direction),
        });
        toast('Destination order updated.', 'success');
        await refreshDestinations();
      } catch {
        toast('Failed to update destination order.', 'error');
      }
    },
    [refreshDestinations]
  );

  const columns = useMemo<ColumnDef<ApiDestination>[]>(
    () => [
      {
        header: 'Destination',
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
              <span className="text-xs text-slate-500">
                /destinations/{slugifyDestinationName(row.original.name)}
              </span>
            </div>
          </div>
        ),
      },
      {
        header: 'Homepage',
        id: 'homepage',
        cell: ({ row }) => {
          const slot = getHomepageSlot(row.original.id, homepageDestinationIds);
          return slot ? (
            <div className="flex flex-wrap gap-2">
              <Badge className="border-green-200 bg-green-50 text-green-700" variant="outline">
                Slot {slot}
              </Badge>
              <Badge variant="outline">
                {homepageVisibilityMap.get(row.original.id) === false ? 'Hidden' : 'Visible'}
              </Badge>
            </div>
          ) : (
            <Badge variant="outline">Backlog</Badge>
          );
        },
      },
      {
        header: 'Discovery data',
        id: 'discovery',
        cell: ({ row }) => (
          <div className="flex flex-col gap-1 text-sm text-slate-600">
            <span>{getExperienceCount(row.original)} linked experiences</span>
            <span className="text-xs text-slate-500">
              {row.original.langKey || 'Default language label'}
            </span>
          </div>
        ),
      },
      {
        header: 'Ordering',
        id: 'order',
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <Badge variant="secondary">Index {row.original.orderIndex ?? 0}</Badge>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void updateOrder(row.original, -1);
              }}
            >
              Up
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void updateOrder(row.original, 1);
              }}
            >
              Down
            </Button>
          </div>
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
              onClick={() => setSelectedDestinationId(row.original.id)}
            >
              Open
            </Button>
            <Button size="sm" variant="outline" asChild>
              <Link href="/admin/homepage">Homepage</Link>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                askConfirm(
                  'Delete destination',
                  `Delete ${row.original.name}? This will remove it from destination management.`,
                  async () => {
                    try {
                      await destinationsApi.delete(row.original.id);
                      toast('Destination deleted.', 'success');
                      await refreshDestinations();
                    } catch {
                      toast('Failed to delete destination.', 'error');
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
    [askConfirm, homepageDestinationIds, homepageVisibilityMap, refreshDestinations, updateOrder]
  );

  if (destinationsQuery.isPending || homepageQuery.isPending) {
    return <AdminLoadingState label="Loading destinations..." />;
  }

  if (destinationsQuery.error || homepageQuery.error) {
    return (
      <AdminErrorState
        title="Destinations unavailable"
        message="The destination directory could not be loaded."
        onRetry={() => {
          void refreshDestinations();
        }}
      />
    );
  }

  return (
    <>
      <section className="flex flex-col gap-6">
        <AdminPageHeader
          title="Destinations"
          description="Manage discovery destinations that feed the homepage, landing pages, and merchandising surfaces."
          meta={
            <>
              <Badge variant="secondary">{destinations.length} destinations</Badge>
              <Badge variant="outline">
                {homepageDestinationIds.length} currently highlighted on homepage
              </Badge>
            </>
          }
          actions={
            <>
              <Button
                variant="outline"
                onClick={() => {
                  exportCSV(
                    'destinations.csv',
                    ['Name', 'Homepage Slot', 'Order Index', 'Experience Count', 'Language Key'],
                    filteredDestinations.map((destination) => [
                      destination.name,
                      String(getHomepageSlot(destination.id, homepageDestinationIds) ?? ''),
                      String(destination.orderIndex ?? 0),
                      String(getExperienceCount(destination)),
                      destination.langKey || '',
                    ])
                  );
                }}
              >
                <Download data-icon="inline-start" />
                Export CSV
              </Button>
              <Button
                onClick={() => {
                  setDraft(EMPTY_DRAFT);
                  setSelectedDestinationId('new');
                }}
              >
                <PencilLine data-icon="inline-start" />
                New destination
              </Button>
            </>
          }
        />

        <AdminStatsStrip
          items={[
            {
              label: 'Homepage live',
              value:
                homepageQuery.data?.insights?.visibleDestinationCount ??
                homepageDestinationIds.length,
              icon: Globe2,
              hint: 'Destinations already merchandised on the homepage',
            },
            {
              label: 'Backlog',
              value: destinations.length - homepageDestinationIds.length,
              icon: Compass,
              hint: 'Destinations available for future campaigns',
            },
            {
              label: 'Hidden on homepage',
              value: (homepageQuery.data?.destinations ?? []).filter(
                (destination) => destination.isVisible === false
              ).length,
              icon: MapPinned,
              hint: 'Destinations still ordered but toggled off in homepage discovery',
            },
          ]}
          className="xl:grid-cols-3 2xl:grid-cols-3"
        />

        <AdminFiltersBar>
          <Button
            size="sm"
            variant={homepageFilter === 'all' ? 'default' : 'outline'}
            onClick={() => setHomepageFilter('all')}
          >
            All
          </Button>
          <Button
            size="sm"
            variant={homepageFilter === 'homepage' ? 'default' : 'outline'}
            onClick={() => setHomepageFilter('homepage')}
          >
            Homepage live
          </Button>
          <Button
            size="sm"
            variant={homepageFilter === 'backlog' ? 'default' : 'outline'}
            onClick={() => setHomepageFilter('backlog')}
          >
            Backlog
          </Button>
        </AdminFiltersBar>

        <Card>
          <CardContent className="p-0">
            <AdminDataTable
              columns={columns}
              data={filteredDestinations}
              emptyMessage="No destinations match the current filters."
            />
          </CardContent>
        </Card>
      </section>

      <AdminEntityDrawer
        open={Boolean(selectedDestinationId)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedDestinationId(null);
          }
        }}
        title={
          draft.id && draft.id !== 'new' ? draft.name || 'Destination detail' : 'New destination'
        }
        description="Control homepage readiness, discovery labeling, and the public destination preview."
        footer={
          <div className="flex w-full items-center justify-between gap-3">
            {draft.name ? (
              <Button variant="outline" asChild>
                <Link href="/" target="_blank">
                  <ExternalLink data-icon="inline-start" />
                  Open homepage
                </Link>
              </Button>
            ) : (
              <span />
            )}
            <Button
              onClick={() => void saveDestination()}
              disabled={isSaving || !draft.name.trim()}
            >
              {isSaving ? 'Saving...' : 'Save destination'}
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-6">
          {draft.image ? (
            <div className="relative h-52 overflow-hidden rounded-3xl border border-slate-200">
              <Image
                src={draft.image}
                alt={draft.name || 'Destination image'}
                fill
                className="object-cover"
                unoptimized
              />
            </div>
          ) : null}

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="destination-name">Destination name</Label>
              <Input
                id="destination-name"
                value={draft.name}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, name: event.target.value }))
                }
                placeholder="Istanbul"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="destination-order">Order index</Label>
              <Input
                id="destination-order"
                type="number"
                value={draft.orderIndex}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, orderIndex: event.target.value }))
                }
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="destination-image">Hero image URL</Label>
              <Input
                id="destination-image"
                value={draft.image}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, image: event.target.value }))
                }
                placeholder="https://..."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="destination-count">Experience count label</Label>
              <Input
                id="destination-count"
                value={draft.tourCount}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, tourCount: event.target.value }))
                }
                placeholder="24"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="destination-lang">Language key</Label>
              <Input
                id="destination-lang"
                value={draft.langKey}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, langKey: event.target.value }))
                }
                placeholder="destinations.istanbul"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-sm font-semibold text-slate-900">Homepage status</h3>
              <p className="mt-2 text-sm text-slate-600">
                {draft.id && homepageDestinationIds.includes(draft.id)
                  ? `Currently surfaced on homepage in slot ${getHomepageSlot(draft.id, homepageDestinationIds)}.`
                  : 'Not currently included on homepage ordering.'}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-sm font-semibold text-slate-900">Public preview</h3>
              <p className="mt-2 text-sm text-slate-600">
                Homepage label preview: {draft.name || 'Your destination'}
              </p>
            </div>
          </div>
        </div>
      </AdminEntityDrawer>
      {confirmDialog}
    </>
  );
}
