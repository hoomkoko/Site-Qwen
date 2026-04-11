'use client';

import { useCallback, useEffect, useState } from 'react';

import { toast } from '@/components/Toast';
import {
  createTourSavedView,
  mergeTourColumnVisibility,
  TOUR_COLUMN_STORAGE_KEY,
  TOUR_VIEW_STORAGE_KEY,
  type TourColumnVisibility,
  type TourFilterState,
  type TourSavedView,
} from '@/features/admin/tours/components/tours-page-utils';

function loadSavedViews() {
  if (typeof window === 'undefined') {
    return [];
  }

  try {
    const storedViews = window.localStorage.getItem(TOUR_VIEW_STORAGE_KEY);
    return storedViews ? (JSON.parse(storedViews) as TourSavedView[]) : [];
  } catch {
    return [];
  }
}

function loadColumnVisibility() {
  if (typeof window === 'undefined') {
    return mergeTourColumnVisibility();
  }

  try {
    const storedColumns = window.localStorage.getItem(TOUR_COLUMN_STORAGE_KEY);
    return storedColumns
      ? mergeTourColumnVisibility(JSON.parse(storedColumns) as TourColumnVisibility)
      : mergeTourColumnVisibility();
  } catch {
    return mergeTourColumnVisibility();
  }
}

export function useTourViewPreferences({
  filters,
  setFilters,
}: {
  filters: TourFilterState;
  setFilters: (next: Partial<TourFilterState>) => void;
}) {
  const [savedViews, setSavedViews] = useState<TourSavedView[]>(loadSavedViews);
  const [selectedView, setSelectedView] = useState('all');
  const [columnVisibility, setColumnVisibility] =
    useState<TourColumnVisibility>(loadColumnVisibility);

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

  const saveCurrentView = useCallback(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const name = window.prompt('Saved view name');
    if (!name?.trim()) {
      return;
    }

    const nextView = createTourSavedView(name, filters, columnVisibility);

    setSavedViews((current) => {
      const remaining = current.filter((view) => view.name !== nextView.name);
      return [...remaining, nextView];
    });
    setSelectedView(nextView.name);
    toast('Current tour view saved.', 'success');
  }, [columnVisibility, filters]);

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
      setColumnVisibility(mergeTourColumnVisibility(nextView.columns));
      toast(`Applied saved view "${value}".`, 'success');
    },
    [savedViews, setFilters]
  );

  const clearSavedViews = useCallback(() => {
    setSelectedView('all');
    setSavedViews([]);
    toast('Saved tour views cleared.', 'info');
  }, []);

  const toggleColumn = useCallback((key: string, checked: boolean) => {
    setColumnVisibility((current) => ({
      ...current,
      [key]: checked,
    }));
  }, []);

  return {
    applySavedView,
    clearSavedViews,
    columnVisibility,
    saveCurrentView,
    savedViews,
    selectedView,
    setColumnVisibility,
    toggleColumn,
  };
}
