'use client';

import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import { useQueries, useQueryClient } from '@tanstack/react-query';
import { Download, RefreshCw, WandSparkles } from 'lucide-react';

import { PaginationBar, exportCSV } from '@/features/admin/shared/lib/admin-screen-utils';
import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useCurrency } from '@/context/CurrencyContext';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { useAdminSearchQuery } from '@/features/admin/shared/hooks/use-admin-search-query';
import { useAdminUrlState } from '@/features/admin/shared/hooks/use-admin-url-state';
import {
  AdminDataTable,
  AdminErrorState,
  AdminListScaffold,
  AdminLoadingState,
} from '@/features/admin/shared/components';
import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import {
  TourSavedViewsSection,
  ToursBulkActionsSection,
  ToursFiltersSection,
  ToursStatsSection,
} from '@/features/admin/tours/components/ToursPageSections';
import {
  createTourTableColumns,
  getVisibleTourColumns,
} from '@/features/admin/tours/components/tour-table-columns';
import {
  TOUR_FILTER_DEFAULTS,
  type TourFilterState,
} from '@/features/admin/tours/components/tours-page-utils';
import { useTourViewPreferences } from '@/features/admin/tours/components/useTourViewPreferences';
import { useToursQuery, type TourInventoryFilters } from '@/features/admin/tours/queries';
import { categoriesApi, locationsApi, toursApi, type ApiTour } from '@/lib/api-client';

export default function ToursPageClient() {
  const {
    filters: urlFilters,
    page,
    setPage,
    setFilters,
  } = useAdminUrlState({
    defaults: TOUR_FILTER_DEFAULTS,
  });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const searchQuery = useAdminSearchQuery();
  const { formatPrice } = useCurrency();
  const queryClient = useQueryClient();
  const { askConfirm, confirmDialog } = useAdminConfirmDialog();

  const filters = useMemo<TourInventoryFilters>(
    () => ({
      page,
      status: urlFilters.status,
      categoryId: urlFilters.categoryId,
      locationId: urlFilters.locationId,
      featured: urlFilters.featured,
      pricingType: urlFilters.pricingType,
      hasMissingMedia: urlFilters.hasMissingMedia === 'true',
      missingHighlights: urlFilters.missingHighlights === 'true',
      hasMissingContent: urlFilters.hasMissingContent === 'true',
      lowRated: urlFilters.lowRated === 'true',
      q: searchQuery,
      sort: urlFilters.sort,
    }),
    [
      urlFilters.categoryId,
      urlFilters.featured,
      urlFilters.hasMissingContent,
      urlFilters.hasMissingMedia,
      urlFilters.locationId,
      urlFilters.lowRated,
      urlFilters.missingHighlights,
      urlFilters.pricingType,
      urlFilters.sort,
      urlFilters.status,
      page,
      searchQuery,
    ]
  );

  const toursQuery = useToursQuery(filters);

  const [categoriesQuery, locationsQuery] = useQueries({
    queries: [
      {
        queryKey: adminQueryKeys.categories.list(),
        queryFn: () => categoriesApi.list(),
      },
      {
        queryKey: adminQueryKeys.locations.list(),
        queryFn: () => locationsApi.list(),
      },
    ],
  });

  const refreshTours = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.tours.all }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard.all }),
    ]);
  }, [queryClient]);

  const tours = useMemo(() => toursQuery.data?.tours ?? [], [toursQuery.data?.tours]);
  const allSelectedOnPage =
    tours.length > 0 && tours.every((tour) => selectedIds.includes(tour.id));
  const selectedTours = tours.filter((tour) => selectedIds.includes(tour.id));
  const averageCompleteness = tours.length
    ? Math.round(
        tours.reduce((sum, tour) => sum + (tour.completeness?.score ?? 0), 0) / tours.length
      )
    : 0;
  const activeToursCount = tours.filter((tour) => tour.status === 'active').length;
  const draftToursCount = tours.filter((tour) => tour.status === 'draft').length;
  const readyForMerchandisingCount = tours.filter(
    (tour) => !tour.isFeatured && (tour.completeness?.score ?? 0) >= 80
  ).length;
  const contentRiskCount = tours.filter(
    (tour) => (tour.completeness?.issues.length ?? 0) > 0
  ).length;

  const {
    applySavedView,
    clearSavedViews,
    columnVisibility,
    saveCurrentView,
    savedViews,
    selectedView,
    toggleColumn,
  } = useTourViewPreferences({
    filters: urlFilters as TourFilterState,
    setFilters,
  });

  const handleClone = useCallback(
    async (id: string) => {
      try {
        const original = await toursApi.get(id);
        const tour = (
          typeof original === 'object' && original !== null && 'tour' in original
            ? original.tour
            : original
        ) as ApiTour | undefined;

        if (!tour?.id) {
          throw new Error('Tour not found');
        }

        const nextTour = { ...tour } as Record<string, unknown>;
        delete nextTour.id;
        delete nextTour.createdAt;
        delete nextTour.updatedAt;
        delete nextTour.slug;
        await toursApi.create({ ...nextTour, title: `${tour.title} (Copy)` });
        toast('Tour duplicated.', 'success');
        await refreshTours();
      } catch {
        toast('Failed to duplicate tour.', 'error');
      }
    },
    [refreshTours]
  );

  const handleBulkUpdate = useCallback(
    async (changes: Record<string, unknown>, successMessage: string) => {
      try {
        await Promise.all(selectedIds.map((id) => toursApi.update(id, changes)));
        setSelectedIds([]);
        toast(successMessage, 'success');
        await refreshTours();
      } catch {
        toast('Bulk action failed.', 'error');
      }
    },
    [refreshTours, selectedIds]
  );

  const columns = useMemo(
    () =>
      createTourTableColumns({
        allSelectedOnPage,
        formatPrice,
        onCloneTour: (id) => {
          void handleClone(id);
        },
        onDeleteTour: (tour) => {
          void askConfirm(
            'Delete tour',
            `Delete "${tour.title}"? This action cannot be undone.`,
            async () => {
              try {
                await toursApi.delete(tour.id);
                toast('Tour deleted.', 'success');
                await refreshTours();
              } catch {
                toast('Failed to delete tour.', 'error');
              }
            }
          );
        },
        onSelectAllOnPage: (checked) => {
          setSelectedIds(checked ? tours.map((tour) => tour.id) : []);
        },
        onToggleTourSelection: (id, checked) => {
          setSelectedIds((current) =>
            checked
              ? Array.from(new Set([...current, id]))
              : current.filter((currentId) => currentId !== id)
          );
        },
        selectedIds,
      }),
    [allSelectedOnPage, askConfirm, formatPrice, handleClone, refreshTours, selectedIds, tours]
  );

  const visibleColumns = useMemo(
    () => getVisibleTourColumns(columns, columnVisibility),
    [columnVisibility, columns]
  );

  const locations = Array.isArray(locationsQuery.data)
    ? locationsQuery.data
    : (locationsQuery.data?.locations ?? []);

  if (toursQuery.isPending || categoriesQuery.isPending || locationsQuery.isPending) {
    return <AdminLoadingState label="Loading tour inventory..." />;
  }

  if (toursQuery.error || categoriesQuery.error || locationsQuery.error) {
    return (
      <AdminErrorState
        title="Tour inventory unavailable"
        message="The main catalog table could not be loaded right now."
        onRetry={() => {
          void refreshTours();
        }}
      />
    );
  }

  return (
    <>
      <AdminListScaffold
        eyebrow="Catalog"
        title="Tour Catalog"
        description="Operate the tour inventory with quality scoring, saved merchandising views, and bulk actions for publishing."
        meta={
          <>
            <Badge variant="secondary">{toursQuery.data?.pagination?.total ?? 0} total tours</Badge>
            <Badge variant="outline">{averageCompleteness}% avg completeness</Badge>
            {searchQuery ? <Badge variant="outline">Search: {searchQuery}</Badge> : null}
          </>
        }
        actions={
          <>
            <Button asChild>
              <Link href={adminRoutes.newTour()}>
                <WandSparkles data-icon="inline-start" />
                New tour
              </Link>
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                exportCSV(
                  'tour-inventory.csv',
                  ['Title', 'Status', 'Category', 'Location', 'Price', 'Completeness'],
                  tours.map((tour) => [
                    tour.title,
                    tour.status || '',
                    tour.category?.name || '',
                    tour.location?.name || '',
                    String(tour.basePrice ?? tour.price ?? 0),
                    String(tour.completeness?.score ?? 0),
                  ])
                );
              }}
            >
              <Download data-icon="inline-start" />
              Export CSV
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                void refreshTours();
              }}
            >
              <RefreshCw data-icon="inline-start" />
              Refresh
            </Button>
          </>
        }
        prelude={
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
            <div className="admin-panel-card grid gap-4 p-4 md:grid-cols-3">
              {[
                ['Active tours', String(activeToursCount)],
                ['Draft tours', String(draftToursCount)],
                ['Featured in view', String(tours.filter((tour) => tour.isFeatured).length)],
              ].map(([label, value]) => (
                <div key={label} className="space-y-1">
                  <p className="text-xs font-semibold tracking-[0.14em] text-slate-500 uppercase">
                    {label}
                  </p>
                  <p className="text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
                </div>
              ))}
            </div>
            <div className="admin-panel-card flex flex-col gap-2 p-4">
              <p className="text-sm font-semibold text-slate-900">Merchandising queue</p>
              <p className="text-sm text-slate-500">
                {readyForMerchandisingCount} tour{readyForMerchandisingCount === 1 ? '' : 's'} are
                ready for promotion and {contentRiskCount} still need content cleanup.
              </p>
            </div>
          </div>
        }
        stats={
          <ToursStatsSection
            featuredCount={tours.filter((tour) => tour.isFeatured).length}
            lowRatedCount={
              tours.filter((tour) => (tour.rating ?? 0) > 0 && (tour.rating ?? 0) < 4).length
            }
            missingContentCount={
              tours.filter((tour) => (tour.completeness?.issues.length ?? 0) > 0).length
            }
          />
        }
        savedViews={
          <TourSavedViewsSection
            columnVisibility={columnVisibility}
            onApplySavedView={applySavedView}
            onClearSavedViews={clearSavedViews}
            onSaveCurrentView={saveCurrentView}
            onToggleColumn={toggleColumn}
            savedViews={savedViews}
            selectedView={selectedView}
          />
        }
        filters={
          <ToursFiltersSection
            categories={(categoriesQuery.data ?? []).map((category) => ({
              id: category.id,
              name: category.name,
            }))}
            filters={urlFilters}
            locations={locations.map((location) => ({
              id: location.id,
              name: location.name,
            }))}
            onSetCategoryId={(value) => setFilters({ categoryId: value })}
            onSetFeatured={(value) => setFilters({ featured: value })}
            onSetLocationId={(value) => setFilters({ locationId: value })}
            onSetPricingType={(value) => setFilters({ pricingType: value })}
            onSetSort={(value) => setFilters({ sort: value })}
            onSetStatus={(value) => setFilters({ status: value })}
            onToggleLowRated={() =>
              setFilters({ lowRated: urlFilters.lowRated === 'true' ? 'false' : 'true' })
            }
            onToggleMissingContent={() =>
              setFilters({
                hasMissingContent: urlFilters.hasMissingContent === 'true' ? 'false' : 'true',
              })
            }
            onToggleMissingHighlights={() =>
              setFilters({
                missingHighlights: urlFilters.missingHighlights === 'true' ? 'false' : 'true',
              })
            }
            onToggleMissingMedia={() =>
              setFilters({
                hasMissingMedia: urlFilters.hasMissingMedia === 'true' ? 'false' : 'true',
              })
            }
          />
        }
        bulkActions={
          <ToursBulkActionsSection
            count={selectedIds.length}
            onClear={() => setSelectedIds([])}
            onDeleteSelected={() =>
              askConfirm(
                'Delete selected tours',
                `Delete ${selectedIds.length} selected tours? This action cannot be undone.`,
                async () => {
                  try {
                    await Promise.all(selectedIds.map((id) => toursApi.delete(id)));
                    setSelectedIds([]);
                    toast('Selected tours deleted.', 'success');
                    await refreshTours();
                  } catch {
                    toast('Failed to delete selected tours.', 'error');
                  }
                }
              )
            }
            onExportSelected={() => {
              exportCSV(
                'selected-tours.csv',
                ['Title', 'Status', 'Completeness'],
                selectedTours.map((tour) => [
                  tour.title,
                  tour.status || '',
                  String(tour.completeness?.score ?? 0),
                ])
              );
            }}
            onFeature={() => {
              void handleBulkUpdate({ isFeatured: true }, 'Selected tours featured.');
            }}
            onPause={() => {
              void handleBulkUpdate({ status: 'inactive' }, 'Selected tours paused.');
            }}
            onPublish={() => {
              void handleBulkUpdate({ status: 'active' }, 'Selected tours published.');
            }}
            onUnfeature={() => {
              void handleBulkUpdate({ isFeatured: false }, 'Selected tours unfeatured.');
            }}
          />
        }
        table={
          <div className="admin-panel-card overflow-hidden">
            <AdminDataTable
              columns={visibleColumns}
              data={tours}
              emptyMessage="No tours match the current admin filters."
            />
            <PaginationBar
              page={page}
              total={toursQuery.data?.pagination?.total ?? 0}
              perPage={20}
              onPageChange={(nextPage) => {
                setSelectedIds([]);
                setPage(nextPage);
              }}
            />
          </div>
        }
      />
      {confirmDialog}
    </>
  );
}
