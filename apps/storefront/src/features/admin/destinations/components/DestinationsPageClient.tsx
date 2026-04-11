'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Compass, Download, ExternalLink, Globe2, MapPinned, PencilLine } from 'lucide-react';

import { exportCSV } from '@/features/admin/shared/lib/admin-screen-utils';
import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  AdminChangeHistoryPanel,
  AdminDataTable,
  AdminEntityCompleteness,
  AdminEntityDrawer,
  AdminErrorState,
  AdminFiltersBar,
  AdminLoadingState,
  AdminMediaField,
  AdminPageHeader,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import { useDestinationsPageQueries } from '@/features/admin/destinations/queries';
import { useHomepageQuery } from '@/features/admin/homepage/queries';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { useAdminSearchQuery } from '@/features/admin/shared/hooks/use-admin-search-query';
import { evaluateDestinationCompleteness } from '@/features/admin/shared/lib/entity-completeness';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { hasAdminCapability } from '@/features/admin/shared/utils/permissions';
import { useAuth } from '@/context/AuthContext';
import { destinationsApi, type ApiDestination } from '@/lib/api-client';

function slugifyDestinationName(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function normalizeDestinationCountLabel(value: string) {
  return value.replace(/[^0-9+]/g, '').replace(/\+{2,}/g, '+');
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
  const { user } = useAuth();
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
  const destinationSlugPreview = useMemo(() => slugifyDestinationName(draft.name), [draft.name]);
  const suggestedLangKey = useMemo(
    () => (destinationSlugPreview ? `destinations.${destinationSlugPreview}` : ''),
    [destinationSlugPreview]
  );
  const isHomepageDestination = draft.id ? homepageDestinationIds.includes(draft.id) : false;
  const homepageSlot = draft.id ? getHomepageSlot(draft.id, homepageDestinationIds) : null;
  const canReadAudit = hasAdminCapability(user?.role, 'audit:read');
  const destinationCompleteness = useMemo(
    () =>
      evaluateDestinationCompleteness({
        destination: {
          id: draft.id || undefined,
          name: draft.name,
          image: draft.image || null,
          tourCount: draft.tourCount || null,
          langKey: draft.langKey || null,
          orderIndex: Number(draft.orderIndex || 0),
        },
        isHomepageDestination,
      }),
    [
      draft.id,
      draft.image,
      draft.langKey,
      draft.name,
      draft.orderIndex,
      draft.tourCount,
      isHomepageDestination,
    ]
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
    const trimmedName = draft.name.trim();
    const trimmedImage = draft.image.trim();
    const trimmedLangKey = draft.langKey.trim();
    const trimmedTourCount = draft.tourCount.trim();
    const parsedOrderIndex = Number(draft.orderIndex || '0');

    if (!trimmedName) {
      toast('Destination name is required.', 'error');
      return;
    }

    if (!Number.isInteger(parsedOrderIndex) || parsedOrderIndex < 0) {
      toast('Order index must be a non-negative whole number.', 'error');
      return;
    }

    if (trimmedTourCount && !/^\d+\+?$/.test(trimmedTourCount)) {
      toast('Experience count should look like 24 or 24+.', 'error');
      return;
    }

    if (isHomepageDestination && !trimmedImage) {
      toast('Homepage destinations need a hero image before they can be updated.', 'error');
      return;
    }

    try {
      setIsSaving(true);
      const payload = {
        name: trimmedName,
        image: trimmedImage || null,
        tourCount: trimmedTourCount || null,
        langKey: trimmedLangKey || null,
        orderIndex: parsedOrderIndex,
      };

      if (draft.id) {
        await destinationsApi.update(draft.id, payload);
        toast('Destination updated.', 'success');
      } else {
        await destinationsApi.create(payload);
        toast('Destination created.', 'success');
      }

      await refreshDestinations();
      setDraft(EMPTY_DRAFT);
      setSelectedDestinationId(null);
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Failed to save destination.', 'error');
    } finally {
      setIsSaving(false);
    }
  }, [draft, isHomepageDestination, refreshDestinations]);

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
              disabled={
                isSaving || !draft.name.trim() || (isHomepageDestination && !draft.image.trim())
              }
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
              <p className="text-xs text-slate-500">
                Public slug preview: /destinations/{destinationSlugPreview || 'pending-slug'}
              </p>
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
              <AdminMediaField
                label="Hero image"
                value={draft.image}
                onChange={(image) => setDraft((current) => ({ ...current, image }))}
                helperText="Use a library asset so destination imagery stays reusable across homepage and discovery modules."
                pickerTitle="Choose destination image"
                pickerDescription="Select the hero image used for this destination in editorial and discovery surfaces."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="destination-count">Experience count label</Label>
              <Input
                id="destination-count"
                value={draft.tourCount}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    tourCount: normalizeDestinationCountLabel(event.target.value),
                  }))
                }
                placeholder="24 or 24+"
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
                placeholder={suggestedLangKey || 'destinations.istanbul'}
              />
              {suggestedLangKey && !draft.langKey.trim() ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setDraft((current) => ({ ...current, langKey: suggestedLangKey }))}
                >
                  Use suggested key
                </Button>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-sm font-semibold text-slate-900">Homepage status</h3>
              <p className="mt-2 text-sm text-slate-600">
                {isHomepageDestination
                  ? `Currently surfaced on homepage in slot ${homepageSlot}.`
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

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-sm font-semibold text-slate-900">Media readiness</h3>
              <p className="mt-2 text-sm text-slate-600">
                {draft.image
                  ? 'Destination hero image is ready for homepage and discovery modules.'
                  : 'Add a hero image so this destination is ready for editorial surfaces.'}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-sm font-semibold text-slate-900">Localization</h3>
              <p className="mt-2 text-sm text-slate-600">
                {draft.langKey.trim()
                  ? `Using language key ${draft.langKey.trim()}.`
                  : `Suggested key: ${suggestedLangKey || 'pending'}.`}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-sm font-semibold text-slate-900">Merchandising label</h3>
              <p className="mt-2 text-sm text-slate-600">
                {draft.tourCount.trim()
                  ? `Experience count label will render as ${draft.tourCount.trim()}.`
                  : 'Set an experience count label such as 24 or 24+.'}
              </p>
            </div>
          </div>

          <div
            className={
              canReadAudit && draft.id
                ? 'grid gap-6 xl:grid-cols-[minmax(0,1fr),360px]'
                : 'grid gap-6'
            }
          >
            <AdminEntityCompleteness
              report={destinationCompleteness}
              title="Production readiness"
              description="Keep destination merchandising data complete for homepage and discovery use."
            />

            {canReadAudit && draft.id ? (
              <AdminChangeHistoryPanel
                targetType="Destination"
                targetId={draft.id}
                entityLabel={draft.name || 'destination'}
                description="Recent admin changes recorded for this destination."
              />
            ) : null}
          </div>
        </div>
      </AdminEntityDrawer>
      {confirmDialog}
    </>
  );
}
