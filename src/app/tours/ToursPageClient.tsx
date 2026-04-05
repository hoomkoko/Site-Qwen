'use client';

import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { FilterToolbar } from './components/FilterToolbar';
import { ToursResultsSection } from './components/ToursResultsSection';
import { ToursVideoModal } from './components/ToursVideoModal';
import { buildQueryString, type ToursPageFilters } from './tourUtils';
import { useCurrency } from '@/context/CurrencyContext';
import { useI18n } from '@/context/I18nContext';

export type ListingCategory = {
  id: string;
  name: string;
  slug: string;
  count: number;
};

export type ListingLocation = {
  id: string;
  name: string;
  slug: string;
  count: number;
};

export type ListingTour = {
  id: string;
  title: string;
  slug: string | null;
  price: number;
  mainImage: string | null;
  gallery: string[];
  sideImages: string[];
  videoUrl: string | null;
  badge: string | null;
  customTag: string | null;
  rating: number;
  reviewCount: number;
  durationText: string | null;
  durationHours: number | null;
  adultPrice: number | null;
  adultDiscount: number | null;
  basePriceDiscount: number | null;
  isGroupPackage: boolean;
  currency: string;
  category: { id: string; name: string; slug: string; color: string | null } | null;
  location: { id: string; name: string; slug: string } | null;
};

export type ToursPageInitialFilters = ToursPageFilters;

type Props = {
  initialTours: ListingTour[];
  categories: ListingCategory[];
  locations: ListingLocation[];
  initialFilters: ToursPageInitialFilters;
  maxAvailablePrice: number;
};

const DURATION_OPTIONS = [
  { value: 'short', label: '0-3 hours' },
  { value: 'medium', label: '3-6 hours' },
  { value: 'long', label: '6+ hours' },
];

const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'price-low', label: 'Price: Low to High' },
  { value: 'price-high', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'newest', label: 'Newest' },
];

export default function ToursPageClient({
  initialTours,
  categories,
  locations,
  initialFilters,
  maxAvailablePrice,
}: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useI18n();
  const { formatPrice } = useCurrency();

  const [searchQuery, setSearchQuery] = useState(initialFilters.searchQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialFilters.searchQuery);
  const [selectedCategories, setSelectedCategories] = useState(initialFilters.selectedCategories);
  const [selectedLocations, setSelectedLocations] = useState(initialFilters.selectedLocations);
  const [selectedDurations, setSelectedDurations] = useState(initialFilters.selectedDurations);
  const [maxPrice, setMaxPrice] = useState(initialFilters.maxPrice);
  const [sortBy, setSortBy] = useState(initialFilters.sortBy);
  const [activeVideo, setActiveVideo] = useState<string | null>(null);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const filterBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearchQuery(initialFilters.searchQuery);
    setDebouncedQuery(initialFilters.searchQuery);
    setSelectedCategories(initialFilters.selectedCategories);
    setSelectedLocations(initialFilters.selectedLocations);
    setSelectedDurations(initialFilters.selectedDurations);
    setMaxPrice(initialFilters.maxPrice);
    setSortBy(initialFilters.sortBy);
  }, [initialFilters]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedQuery(searchQuery), 250);
    return () => window.clearTimeout(timeoutId);
  }, [searchQuery]);

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (filterBarRef.current && !filterBarRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    };

    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []);

  useEffect(() => {
    const nextQuery = buildQueryString(
      {
        searchQuery: debouncedQuery,
        selectedCategories,
        selectedLocations,
        selectedDurations,
        maxPrice,
        sortBy,
      },
      maxAvailablePrice
    );

    const currentQuery = searchParams.toString();
    if (nextQuery === currentQuery) return;

    startTransition(() => {
      const target = nextQuery ? `${pathname}?${nextQuery}` : pathname;
      router.replace(target, { scroll: false });
    });
  }, [
    debouncedQuery,
    maxPrice,
    pathname,
    router,
    searchParams,
    selectedCategories,
    selectedDurations,
    selectedLocations,
    sortBy,
    maxAvailablePrice,
  ]);

  const totalActiveFilters =
    selectedCategories.length +
    selectedLocations.length +
    selectedDurations.length +
    (maxPrice < maxAvailablePrice ? 1 : 0);
  const hasActiveFilters = totalActiveFilters > 0 || searchQuery.trim().length > 0;

  const sortOptions = useMemo(
    () => [
      { value: 'recommended', label: t('recommended') || SORT_OPTIONS[0].label },
      { value: 'price-low', label: t('price_low') || SORT_OPTIONS[1].label },
      { value: 'price-high', label: t('price_high') || SORT_OPTIONS[2].label },
      { value: 'rating', label: t('rating') || SORT_OPTIONS[3].label },
      { value: 'newest', label: SORT_OPTIONS[4].label },
    ],
    [t]
  );

  const activeFilterPills = useMemo(
    () => [
      ...(searchQuery.trim().length > 0
        ? [
            {
              key: 'search',
              label: `Search: ${searchQuery.trim()}`,
              onRemove: () => {
                setSearchQuery('');
                setDebouncedQuery('');
              },
            },
          ]
        : []),
      ...selectedCategories.map((slug) => ({
        key: `category-${slug}`,
        label: categories.find((category) => category.slug === slug)?.name ?? slug,
        onRemove: () =>
          setSelectedCategories((current) => current.filter((value) => value !== slug)),
      })),
      ...selectedLocations.map((slug) => ({
        key: `location-${slug}`,
        label: locations.find((location) => location.slug === slug)?.name ?? slug,
        onRemove: () =>
          setSelectedLocations((current) => current.filter((value) => value !== slug)),
      })),
      ...selectedDurations.map((value) => ({
        key: `duration-${value}`,
        label: DURATION_OPTIONS.find((option) => option.value === value)?.label ?? value,
        onRemove: () =>
          setSelectedDurations((current) => current.filter((entry) => entry !== value)),
      })),
      ...(maxPrice < maxAvailablePrice
        ? [
            {
              key: 'price-max',
              label: `Max ${formatPrice(maxPrice)}`,
              onRemove: () => setMaxPrice(maxAvailablePrice),
            },
          ]
        : []),
    ],
    [
      categories,
      locations,
      maxAvailablePrice,
      maxPrice,
      formatPrice,
      searchQuery,
      selectedCategories,
      selectedDurations,
      selectedLocations,
    ]
  );

  const clearAll = useCallback(() => {
    setSearchQuery('');
    setDebouncedQuery('');
    setSelectedCategories([]);
    setSelectedLocations([]);
    setSelectedDurations([]);
    setMaxPrice(maxAvailablePrice);
    setSortBy('recommended');
  }, [maxAvailablePrice]);

  return (
    <>
      <div className="h-[70px]" />

      <FilterToolbar
        filterBarRef={filterBarRef}
        resultCount={initialTours.length}
        categories={categories}
        locations={locations}
        durationOptions={DURATION_OPTIONS}
        sortOptions={sortOptions}
        searchPlaceholder={t('search_placeholder') || 'Search tours...'}
        openDropdown={openDropdown}
        setOpenDropdown={setOpenDropdown}
        selectedCategories={selectedCategories}
        setSelectedCategories={setSelectedCategories}
        selectedLocations={selectedLocations}
        setSelectedLocations={setSelectedLocations}
        selectedDurations={selectedDurations}
        setSelectedDurations={setSelectedDurations}
        maxAvailablePrice={maxAvailablePrice}
        maxPrice={maxPrice}
        setMaxPrice={setMaxPrice}
        formatPrice={formatPrice}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        sortBy={sortBy}
        setSortBy={setSortBy}
        hasActiveFilters={hasActiveFilters}
        onClearAll={clearAll}
      />

      <ToursResultsSection
        tours={initialTours}
        resultLabel={t('tours_found') || 'tours found'}
        hasActiveFilters={hasActiveFilters}
        activeFilterPills={activeFilterPills}
        onClearAll={clearAll}
        formatPrice={formatPrice}
        onVideoClick={setActiveVideo}
      />

      {activeVideo && (
        <ToursVideoModal videoUrl={activeVideo} onClose={() => setActiveVideo(null)} />
      )}
    </>
  );
}
