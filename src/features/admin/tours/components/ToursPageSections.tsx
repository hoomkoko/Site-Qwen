'use client';

import { Eye, Sparkles, Star } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AdminBulkActionsBar,
  AdminFiltersBar,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import {
  DEFAULT_TOUR_COLUMNS,
  type TourSavedView,
} from '@/features/admin/tours/components/tours-page-utils';

type ToursFilterState = {
  categoryId: string;
  featured: string;
  hasMissingContent: string;
  hasMissingMedia: string;
  locationId: string;
  lowRated: string;
  missingHighlights: string;
  pricingType: string;
  sort: string;
  status: string;
};

type NamedOption = {
  id: string;
  name: string;
};

export function ToursStatsSection({
  lowRatedCount,
  missingContentCount,
  featuredCount,
}: {
  featuredCount: number;
  lowRatedCount: number;
  missingContentCount: number;
}) {
  return (
    <AdminStatsStrip
      items={[
        {
          label: 'Featured in current view',
          value: featuredCount,
          icon: Sparkles,
          hint: 'Tours currently pushed onto discovery surfaces',
        },
        {
          label: 'Low-rated tours',
          value: lowRatedCount,
          icon: Star,
          hint: 'Tours with ratings below 4.0 on the current page',
        },
        {
          label: 'Content risk',
          value: missingContentCount,
          icon: Eye,
          hint: 'Tours that still have missing media or content blocks',
        },
      ]}
    />
  );
}

export function TourSavedViewsSection({
  columnVisibility,
  onApplySavedView,
  onClearSavedViews,
  onSaveCurrentView,
  onToggleColumn,
  savedViews,
  selectedView,
}: {
  columnVisibility: Record<string, boolean>;
  onApplySavedView: (value: string) => void;
  onClearSavedViews: () => void;
  onSaveCurrentView: () => void;
  onToggleColumn: (key: string, checked: boolean) => void;
  savedViews: TourSavedView[];
  selectedView: string;
}) {
  return (
    <div className="admin-panel-card flex flex-col gap-4 p-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-900">Saved catalog views</p>
          <p className="text-sm text-slate-500">
            Keep merchandising presets and column visibility close to the table instead of buried in
            a settings layer.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Select value={selectedView} onValueChange={onApplySavedView}>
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

          <Button variant="outline" size="sm" onClick={onSaveCurrentView}>
            Save current view
          </Button>

          <Button variant="outline" size="sm" onClick={onClearSavedViews}>
            Clear saved views
          </Button>
        </div>
      </div>

      <div className="grid gap-2 md:grid-cols-2 2xl:grid-cols-3">
        {Object.keys(DEFAULT_TOUR_COLUMNS).map((key) => (
          <label
            key={key}
            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-600"
          >
            <span className="font-medium text-slate-700 capitalize">{key}</span>
            <Checkbox
              checked={columnVisibility[key] !== false}
              onCheckedChange={(value) => onToggleColumn(key, Boolean(value))}
            />
          </label>
        ))}
      </div>
    </div>
  );
}

export function ToursFiltersSection({
  categories,
  filters,
  locations,
  onSetCategoryId,
  onSetFeatured,
  onSetPricingType,
  onSetSort,
  onSetStatus,
  onSetLocationId,
  onToggleMissingContent,
  onToggleMissingHighlights,
  onToggleMissingMedia,
  onToggleLowRated,
}: {
  categories: NamedOption[];
  filters: ToursFilterState;
  locations: NamedOption[];
  onSetCategoryId: (value: string) => void;
  onSetFeatured: (value: string) => void;
  onSetLocationId: (value: string) => void;
  onSetPricingType: (value: string) => void;
  onSetSort: (value: string) => void;
  onSetStatus: (value: string) => void;
  onToggleLowRated: () => void;
  onToggleMissingContent: () => void;
  onToggleMissingHighlights: () => void;
  onToggleMissingMedia: () => void;
}) {
  return (
    <AdminFiltersBar
      trailing={
        <div className="flex flex-wrap gap-2">
          <Button
            variant={filters.hasMissingMedia === 'true' ? 'default' : 'outline'}
            size="sm"
            onClick={onToggleMissingMedia}
          >
            Missing media
          </Button>
          <Button
            variant={filters.missingHighlights === 'true' ? 'default' : 'outline'}
            size="sm"
            onClick={onToggleMissingHighlights}
          >
            Missing highlights
          </Button>
          <Button
            variant={filters.hasMissingContent === 'true' ? 'default' : 'outline'}
            size="sm"
            onClick={onToggleMissingContent}
          >
            Missing content
          </Button>
          <Button
            variant={filters.lowRated === 'true' ? 'default' : 'outline'}
            size="sm"
            onClick={onToggleLowRated}
          >
            Low rated
          </Button>
        </div>
      }
    >
      <Select value={filters.status} onValueChange={onSetStatus}>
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

      <Select value={filters.categoryId} onValueChange={onSetCategoryId}>
        <SelectTrigger className="w-[12rem]">
          <SelectValue placeholder="Category" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category.id} value={category.id}>
                {category.name}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>

      <Select value={filters.locationId} onValueChange={onSetLocationId}>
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

      <Select value={filters.featured} onValueChange={onSetFeatured}>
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

      <Select value={filters.pricingType} onValueChange={onSetPricingType}>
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

      <Select value={filters.sort} onValueChange={onSetSort}>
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
  );
}

export function ToursBulkActionsSection({
  count,
  onClear,
  onDeleteSelected,
  onExportSelected,
  onFeature,
  onPause,
  onPublish,
  onUnfeature,
}: {
  count: number;
  onClear: () => void;
  onDeleteSelected: () => void;
  onExportSelected: () => void;
  onFeature: () => void;
  onPause: () => void;
  onPublish: () => void;
  onUnfeature: () => void;
}) {
  return (
    <AdminBulkActionsBar
      count={count}
      label={`${count} tours selected`}
      onClear={onClear}
      actions={
        <>
          <Button size="sm" onClick={onPublish}>
            Publish
          </Button>
          <Button size="sm" variant="outline" onClick={onPause}>
            Pause
          </Button>
          <Button size="sm" variant="outline" onClick={onFeature}>
            Feature
          </Button>
          <Button size="sm" variant="outline" onClick={onUnfeature}>
            Unfeature
          </Button>
          <Button size="sm" variant="outline" onClick={onExportSelected}>
            Export selected
          </Button>
          <Button size="sm" variant="destructive" onClick={onDeleteSelected}>
            Delete selected
          </Button>
        </>
      }
    />
  );
}
