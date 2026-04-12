export function statusTone(status?: string | null) {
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

export const TOUR_VIEW_STORAGE_KEY = 'admin-tour-saved-views';
export const TOUR_COLUMN_STORAGE_KEY = 'admin-tour-columns';
export const DEFAULT_TOUR_COLUMNS: Record<string, boolean> = {
  select: true,
  tour: true,
  status: true,
  pricing: true,
  reviews: true,
  completeness: true,
  updated: true,
  actions: true,
};

export type TourColumnVisibility = Record<string, boolean>;

export type TourSavedView = {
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

export const TOUR_FILTER_DEFAULTS = {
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

export type TourFilterState = typeof TOUR_FILTER_DEFAULTS;

export function mergeTourColumnVisibility(columns?: TourColumnVisibility) {
  return {
    ...DEFAULT_TOUR_COLUMNS,
    ...(columns ?? {}),
  };
}

export function createTourSavedView(
  name: string,
  filters: TourFilterState,
  columns: TourColumnVisibility
): TourSavedView {
  return {
    name: name.trim(),
    filters: {
      status: filters.status,
      categoryId: filters.categoryId,
      locationId: filters.locationId,
      featured: filters.featured,
      pricingType: filters.pricingType,
      sort: filters.sort,
      hasMissingMedia: filters.hasMissingMedia === 'true',
      missingHighlights: filters.missingHighlights === 'true',
      hasMissingContent: filters.hasMissingContent === 'true',
      lowRated: filters.lowRated === 'true',
    },
    columns,
  };
}
