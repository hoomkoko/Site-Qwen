'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueries, useQueryClient } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Copy, Download, Eye, RefreshCw, Sparkles, Star, Trash2, WandSparkles } from 'lucide-react';

import { PaginationBar, exportCSV } from '@/features/admin/shared/lib/admin-screen-utils';
import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCurrency } from '@/context/CurrencyContext';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { useAdminSearchQuery } from '@/features/admin/shared/hooks/use-admin-search-query';
import { useAdminUrlState } from '@/features/admin/shared/hooks/use-admin-url-state';
import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import {
  AdminBulkActionsBar,
  AdminDataTable,
  AdminErrorState,
  AdminFiltersBar,
  AdminListScaffold,
  AdminLoadingState,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import { useToursQuery, type TourInventoryFilters } from '@/features/admin/tours/queries';
import {
  categoriesApi,
  locationsApi,
  toursApi,
  type AdminTourRecord,
  type ApiTour,
} from '@/lib/api-client';

function statusTone(status?: string | null) {
  switch (status) {
    case 'active':
      return 'border-green-200 bg-green-50 text-green-700';
    case 'draft':
      return 'border-amber-200 bg-amber-50 text-amber-700';
    case 'inactive':
      return 'border-slate-200 bg-slate-100 text-slate-700';
    default:
      return 'border-slate-200 bg-slate-100 text-slate-700';
  }
}

const TOUR_VIEW_STORAGE_KEY = 'admin-tour-saved-views';
const TOUR_COLUMN_STORAGE_KEY = 'admin-tour-columns';
const DEFAULT_TOUR_COLUMNS: Record<string, boolean> = {
  select: true,
  tour: true,
  status: true,
  pricing: true,
  reviews: true,
  completeness: true,
  updated: true,
  actions: true,
};

type TourSavedView = {
  name: string;
  filters: {
    status: string;
    categoryId: string;
    locationId: string;
    featured: string;
    pricingType: string;
    sort: string;
    hasMissingMedia: boolean;
    missingHighlights: boolean;
    hasMissingContent: boolean;
    lowRated: boolean;
  };
  columns: Record<string, boolean>;
};

const TOUR_FILTER_DEFAULTS = {
  status: 'all',
  categoryId: 'all',
  locationId: 'all',
  featured: 'all',
  pricingType: 'all',
  sort: 'updated_desc',
  hasMissingMedia: 'false',
  missingHighlights: 'false',
  hasMissingContent: 'false',
  lowRated: 'false',
};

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
  const [savedViews, setSavedViews] = useState<TourSavedView[]>([]);
  const [selectedView, setSelectedView] = useState('all');
  const [columnVisibility, setColumnVisibility] =
    useState<Record<string, boolean>>(DEFAULT_TOUR_COLUMNS);

  const searchQuery = useAdminSearchQuery();
  const { formatPrice } = useCurrency();
  const queryClient = useQueryClient();
  const { askConfirm, confirmDialog } = useAdminConfirmDialog();

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      const storedViews = window.localStorage.getItem(TOUR_VIEW_STORAGE_KEY);
      const storedColumns = window.localStorage.getItem(TOUR_COLUMN_STORAGE_KEY);

      if (storedViews) {
        setSavedViews(JSON.parse(storedViews) as TourSavedView[]);
      }

      if (storedColumns) {
        setColumnVisibility({
          ...DEFAULT_TOUR_COLUMNS,
          ...(JSON.parse(storedColumns) as Record<string, boolean>),
        });
      }
    } catch {
      setSavedViews([]);
      setColumnVisibility(DEFAULT_TOUR_COLUMNS);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(TOUR_VIEW_STORAGE_KEY, JSON.stringify(savedViews));
  }, [savedViews]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(TOUR_COLUMN_STORAGE_KEY, JSON.stringify(columnVisibility));
  }, [columnVisibility]);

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

  const columns = useMemo<ColumnDef<AdminTourRecord>[]>(
    () => [
      {
        id: 'select',
        header: () => (
          <Checkbox
            checked={allSelectedOnPage}
            onCheckedChange={(value) => {
              setSelectedIds(value ? tours.map((tour) => tour.id) : []);
            }}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={selectedIds.includes(row.original.id)}
            onCheckedChange={(value) => {
              setSelectedIds((current) =>
                value
                  ? [...current, row.original.id]
                  : current.filter((id) => id !== row.original.id)
              );
            }}
          />
        ),
      },
      {
        id: 'tour',
        header: 'Tour',
        accessorKey: 'title',
        cell: ({ row }) => (
          <div className="flex min-w-[16rem] flex-col gap-1">
            <span className="font-semibold text-slate-900">{row.original.title}</span>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{row.original.category?.name || 'No category'}</span>
              <span>·</span>
              <span>{row.original.location?.name || 'No location'}</span>
              {row.original.slug ? (
                <>
                  <span>·</span>
                  <span className="truncate">/{row.original.slug}</span>
                </>
              ) : null}
            </div>
          </div>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        accessorKey: 'status',
        cell: ({ row }) => (
          <div className="flex flex-col gap-2">
            <Badge className={statusTone(row.original.status)} variant="outline">
              {row.original.status || 'draft'}
            </Badge>
            {row.original.isFeatured ? <Badge variant="secondary">Featured</Badge> : null}
          </div>
        ),
      },
      {
        header: 'Pricing',
        id: 'pricing',
        cell: ({ row }) => (
          <div className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-slate-900">
              {formatPrice(
                row.original.basePrice ??
                  row.original.price ??
                  row.original.adultPrice ??
                  row.original.otaPrice ??
                  0
              )}
            </span>
            <span className="text-slate-500">{row.original.pricingType || 'No pricing type'}</span>
          </div>
        ),
      },
      {
        header: 'Reviews',
        id: 'reviews',
        cell: ({ row }) => (
          <div className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-slate-900">{row.original.rating ?? 0}/5</span>
            <span className="text-slate-500">{row.original._count?.reviews ?? 0} reviews</span>
          </div>
        ),
      },
      {
        header: 'Completeness',
        id: 'completeness',
        cell: ({ row }) => (
          <div className="min-w-[11rem] space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-slate-900">
                {row.original.completeness?.score ?? 0}%
              </span>
              <span className="text-slate-500">
                {row.original.completeness?.issues.length ?? 0} issues
              </span>
            </div>
            <Progress value={row.original.completeness?.score ?? 0} className="h-2" />
            <p className="line-clamp-2 text-xs text-slate-500">
              {row.original.completeness?.issues.join(', ') || 'Ready for publishing'}
            </p>
          </div>
        ),
      },
      {
        id: 'updated',
        header: 'Updated',
        accessorKey: 'updatedAt',
        cell: ({ row }) => (
          <span className="text-sm text-slate-500">
            {row.original.updatedAt ? new Date(row.original.updatedAt).toLocaleString() : 'N/A'}
          </span>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" asChild>
              <Link href={adminRoutes.tour(row.original.id)}>
                <Eye data-icon="inline-start" />
                Edit
              </Link>
            </Button>
            <Button size="sm" variant="outline" asChild>
              <Link href={adminRoutes.tourOptions(row.original.id)}>Options</Link>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void handleClone(row.original.id);
              }}
            >
              <Copy data-icon="inline-start" />
              Clone
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                askConfirm(
                  'Delete tour',
                  `Delete "${row.original.title}"? This action cannot be undone.`,
                  async () => {
                    try {
                      await toursApi.delete(row.original.id);
                      toast('Tour deleted.', 'success');
                      await refreshTours();
                    } catch {
                      toast('Failed to delete tour.', 'error');
                    }
                  }
                )
              }
            >
              <Trash2 data-icon="inline-start" />
              Delete
            </Button>
          </div>
        ),
      },
    ],
    [allSelectedOnPage, askConfirm, formatPrice, handleClone, refreshTours, selectedIds, tours]
  );

  const locations = Array.isArray(locationsQuery.data)
    ? locationsQuery.data
    : (locationsQuery.data?.locations ?? []);
  const visibleColumns = columns.filter((column) => {
    const key =
      ('id' in column && column.id) ||
      ('accessorKey' in column && typeof column.accessorKey === 'string'
        ? column.accessorKey
        : undefined);

    if (!key) {
      return true;
    }

    return columnVisibility[key] !== false;
  });

  const saveCurrentView = useCallback(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const name = window.prompt('Saved view name');
    if (!name?.trim()) {
      return;
    }

    const nextView: TourSavedView = {
      name: name.trim(),
      filters: {
        status: urlFilters.status,
        categoryId: urlFilters.categoryId,
        locationId: urlFilters.locationId,
        featured: urlFilters.featured,
        pricingType: urlFilters.pricingType,
        sort: urlFilters.sort,
        hasMissingMedia: urlFilters.hasMissingMedia === 'true',
        missingHighlights: urlFilters.missingHighlights === 'true',
        hasMissingContent: urlFilters.hasMissingContent === 'true',
        lowRated: urlFilters.lowRated === 'true',
      },
      columns: columnVisibility,
    };

    setSavedViews((current) => {
      const remaining = current.filter((view) => view.name !== nextView.name);
      return [...remaining, nextView];
    });
    setSelectedView(nextView.name);
    toast('Current tour view saved.', 'success');
  }, [
    urlFilters.categoryId,
    columnVisibility,
    urlFilters.featured,
    urlFilters.hasMissingContent,
    urlFilters.hasMissingMedia,
    urlFilters.locationId,
    urlFilters.lowRated,
    urlFilters.missingHighlights,
    urlFilters.pricingType,
    urlFilters.sort,
    urlFilters.status,
  ]);

  const applySavedView = useCallback(
    (value: string) => {
      setSelectedView(value);
      if (value === 'all') {
        return;
      }

      const nextView = savedViews.find((view) => view.name === value);
      if (!nextView) {
        return;
      }

      setFilters({
        status: nextView.filters.status,
        categoryId: nextView.filters.categoryId,
        locationId: nextView.filters.locationId,
        featured: nextView.filters.featured,
        pricingType: nextView.filters.pricingType,
        sort: nextView.filters.sort,
        hasMissingMedia: String(nextView.filters.hasMissingMedia),
        missingHighlights: String(nextView.filters.missingHighlights),
        hasMissingContent: String(nextView.filters.hasMissingContent),
        lowRated: String(nextView.filters.lowRated),
      });
      setColumnVisibility({ ...DEFAULT_TOUR_COLUMNS, ...nextView.columns });
      toast(`Applied saved view "${value}".`, 'success');
    },
    [savedViews, setFilters]
  );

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
            <Badge variant="secondary">
              {toursQuery.data?.pagination?.total ?? 0} total tours
            </Badge>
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
        stats={
          <AdminStatsStrip
            items={[
              {
                label: 'Featured in current view',
                value: tours.filter((tour) => tour.isFeatured).length,
                icon: Sparkles,
                hint: 'Tours currently pushed onto discovery surfaces',
              },
              {
                label: 'Low-rated tours',
                value: tours.filter((tour) => (tour.rating ?? 0) > 0 && (tour.rating ?? 0) < 4)
                  .length,
                icon: Star,
                hint: 'Tours with ratings below 4.0 on the current page',
              },
              {
                label: 'Content risk',
                value: tours.filter((tour) => (tour.completeness?.issues.length ?? 0) > 0).length,
                icon: Eye,
                hint: 'Tours that still have missing media or content blocks',
              },
            ]}
          />
        }
        savedViews={
          <Card className="admin-panel-card">
            <CardContent className="flex flex-col gap-4 p-4">
              <div className="flex flex-wrap items-center gap-3">
                <Select value={selectedView} onValueChange={applySavedView}>
                  <SelectTrigger className="w-[14rem]">
                    <SelectValue placeholder="Saved views" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="all">Current custom view</SelectItem>
                      {savedViews.map((view) => (
                        <SelectItem key={view.name} value={view.name}>
                          {view.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>

                <Button variant="outline" size="sm" onClick={saveCurrentView}>
                  Save current view
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelectedView('all');
                    setSavedViews([]);
                    toast('Saved tour views cleared.', 'info');
                  }}
                >
                  Clear saved views
                </Button>
              </div>

              <div className="flex flex-wrap gap-3">
                {Object.keys(DEFAULT_TOUR_COLUMNS).map((key) => (
                  <label
                    key={key}
                    className="flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/85 px-3 py-1.5 text-sm text-slate-600"
                  >
                    <Checkbox
                      checked={columnVisibility[key] !== false}
                      onCheckedChange={(value) =>
                        setColumnVisibility((current) => ({
                          ...current,
                          [key]: Boolean(value),
                        }))
                      }
                    />
                    <span className="capitalize">{key}</span>
                  </label>
                ))}
              </div>
            </CardContent>
          </Card>
        }
        filters={
          <AdminFiltersBar
            trailing={
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={urlFilters.hasMissingMedia === 'true' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    setFilters({
                      hasMissingMedia: urlFilters.hasMissingMedia === 'true' ? 'false' : 'true',
                    });
                  }}
                >
                  Missing media
                </Button>
                <Button
                  variant={urlFilters.missingHighlights === 'true' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    setFilters({
                      missingHighlights: urlFilters.missingHighlights === 'true' ? 'false' : 'true',
                    });
                  }}
                >
                  Missing highlights
                </Button>
                <Button
                  variant={urlFilters.hasMissingContent === 'true' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    setFilters({
                      hasMissingContent: urlFilters.hasMissingContent === 'true' ? 'false' : 'true',
                    });
                  }}
                >
                  Missing content
                </Button>
                <Button
                  variant={urlFilters.lowRated === 'true' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    setFilters({
                      lowRated: urlFilters.lowRated === 'true' ? 'false' : 'true',
                    });
                  }}
                >
                  Low rated
                </Button>
              </div>
            }
          >
            <Select
              value={urlFilters.status}
              onValueChange={(value) => setFilters({ status: value })}
            >
              <SelectTrigger className="w-[11rem]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="inactive">Paused</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>

            <Select
              value={urlFilters.categoryId}
              onValueChange={(value) => setFilters({ categoryId: value })}
            >
              <SelectTrigger className="w-[12rem]">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All categories</SelectItem>
                  {(categoriesQuery.data ?? []).map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>

            <Select
              value={urlFilters.locationId}
              onValueChange={(value) => setFilters({ locationId: value })}
            >
              <SelectTrigger className="w-[12rem]">
                <SelectValue placeholder="Location" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All locations</SelectItem>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      {location.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>

            <Select
              value={urlFilters.featured}
              onValueChange={(value) => setFilters({ featured: value })}
            >
              <SelectTrigger className="w-[10rem]">
                <SelectValue placeholder="Featured" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All tours</SelectItem>
                  <SelectItem value="true">Featured</SelectItem>
                  <SelectItem value="false">Not featured</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>

            <Select
              value={urlFilters.pricingType}
              onValueChange={(value) => setFilters({ pricingType: value })}
            >
              <SelectTrigger className="w-[11rem]">
                <SelectValue placeholder="Pricing type" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All pricing</SelectItem>
                  <SelectItem value="PER_PERSON">Per person</SelectItem>
                  <SelectItem value="PER_GROUP">Per group</SelectItem>
                  <SelectItem value="PER_HOUR">Per hour</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>

            <Select value={urlFilters.sort} onValueChange={(value) => setFilters({ sort: value })}>
              <SelectTrigger className="w-[11rem]">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="updated_desc">Recently updated</SelectItem>
                  <SelectItem value="price_asc">Price low to high</SelectItem>
                  <SelectItem value="price_desc">Price high to low</SelectItem>
                  <SelectItem value="rating_desc">Highest rated</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </AdminFiltersBar>
        }
        bulkActions={
          <AdminBulkActionsBar
            count={selectedIds.length}
            label={`${selectedIds.length} tours selected`}
            onClear={() => setSelectedIds([])}
            actions={
              <>
                <Button
                  size="sm"
                  onClick={() => {
                    void handleBulkUpdate({ status: 'active' }, 'Selected tours published.');
                  }}
                >
                  Publish
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void handleBulkUpdate({ status: 'inactive' }, 'Selected tours paused.');
                  }}
                >
                  Pause
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void handleBulkUpdate({ isFeatured: true }, 'Selected tours featured.');
                  }}
                >
                  Feature
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void handleBulkUpdate({ isFeatured: false }, 'Selected tours unfeatured.');
                  }}
                >
                  Unfeature
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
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
                >
                  Export selected
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() =>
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
                >
                  Delete selected
                </Button>
              </>
            }
          />
        }
        table={
          <Card className="admin-panel-card">
            <CardContent className="p-0">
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
            </CardContent>
          </Card>
        }
      />
      {confirmDialog}
    </>
  );
}
