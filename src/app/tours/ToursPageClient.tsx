'use client';

import { useCallback, useEffect, useMemo, useState, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { FilterToolbar } from './components/FilterToolbar';
import { ToursDiscoveryHeader } from './components/ToursDiscoveryHeader';
import { ToursResultsSection } from './components/ToursResultsSection';
import { ToursVideoModal } from './components/ToursVideoModal';
import { buildQueryString, normalizeEllipsis, type ToursPageFilters } from './tourUtils';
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
  country: string | null;
  count: number;
};

export type ListingTour = {
  id: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  slug: string | null;
  price: number;
  mainImage: string | null;
  gallery: string[];
  sideImages: string[];
  videoUrl: string | null;
  badge: string | null;
  highlights: string[];
  customTag: string | null;
  rating: number;
  reviewCount: number;
  durationText: string | null;
  durationHours: number | null;
  adultPrice: number | null;
  adultDiscount: number | null;
  basePriceDiscount: number | null;
  isGroupPackage: boolean;
  meetingInfo: { meetingType?: string | null; pickupDetails?: string | null } | null;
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
  { value: 'short', label: 'Up to 3 hours' },
  { value: 'medium', label: '3 to 6 hours' },
  { value: 'long', label: '6+ hours' },
];

const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'price-low', label: 'Price: Low to High' },
  { value: 'price-high', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'newest', label: 'Newest' },
];

function formatContextLine(tokens: string[]) {
  if (tokens.length === 0) return null;

  const visibleTokens = tokens.slice(0, 3);
  const remainder = tokens.length - visibleTokens.length;

  return `Showing results for: ${visibleTokens.join(' + ')}${remainder > 0 ? ` +${remainder} more` : ''}`;
}

function buildResultsTitle(
  resultCount: number,
  searchTerm: string,
  categoryLabels: string[],
  locationLabels: string[]
) {
  const tourLabel = resultCount === 1 ? 'tour' : 'tours';

  if (searchTerm) {
    return `${resultCount} ${tourLabel} matching "${searchTerm}"`;
  }

  if (categoryLabels.length === 1) {
    const categoryLabel = categoryLabels[0];
    const normalizedCategory = categoryLabel.toLowerCase();

    if (normalizedCategory.includes('private') && normalizedCategory.includes('yacht')) {
      return `${resultCount} private yacht experiences`;
    }

    if (normalizedCategory.includes('sunset')) {
      return `${resultCount} sunset cruises`;
    }

    if (normalizedCategory.includes('dinner')) {
      return `${resultCount} dinner cruises`;
    }

    if (normalizedCategory.includes('city')) {
      return `${resultCount} city tours`;
    }

    return `${resultCount} ${categoryLabel}`;
  }

  if (locationLabels.length === 1) {
    return `${resultCount} ${locationLabels[0]} tours`;
  }

  return `${resultCount} Istanbul tours`;
}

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
  const [isPending, startTransition] = useTransition();
  const { t } = useI18n();
  const { formatPrice } = useCurrency();
  const translateOrFallback = useCallback(
    (key: string, fallback: string) => {
      const translated = t(key);
      return translated === key ? fallback : translated;
    },
    [t]
  );

  const [searchQuery, setSearchQuery] = useState(initialFilters.searchQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialFilters.searchQuery);
  const [selectedCategories, setSelectedCategories] = useState(initialFilters.selectedCategories);
  const [selectedLocations, setSelectedLocations] = useState(initialFilters.selectedLocations);
  const [selectedDurations, setSelectedDurations] = useState(initialFilters.selectedDurations);
  const [maxPrice, setMaxPrice] = useState(initialFilters.maxPrice);
  const [sortBy, setSortBy] = useState(initialFilters.sortBy);
  const [activeVideo, setActiveVideo] = useState<string | null>(null);
  const [activeVideoTitle, setActiveVideoTitle] = useState<string | null>(null);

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
  const searchTerm = searchQuery.trim();

  const searchPlaceholder = normalizeEllipsis(
    translateOrFallback('search_placeholder', 'Search tours, cruises, sunsets, private yachts...')
  );

  const sortOptions = useMemo(
    () => [
      {
        value: 'recommended',
        label: translateOrFallback('recommended', SORT_OPTIONS[0].label),
      },
      { value: 'price-low', label: translateOrFallback('price_low', SORT_OPTIONS[1].label) },
      { value: 'price-high', label: translateOrFallback('price_high', SORT_OPTIONS[2].label) },
      { value: 'rating', label: translateOrFallback('rating', SORT_OPTIONS[3].label) },
      { value: 'newest', label: SORT_OPTIONS[4].label },
    ],
    [translateOrFallback]
  );

  const selectedCategoryLabels = useMemo(
    () =>
      selectedCategories.map(
        (slug) => categories.find((category) => category.slug === slug)?.name ?? slug
      ),
    [categories, selectedCategories]
  );

  const selectedLocationLabels = useMemo(
    () =>
      selectedLocations.map(
        (slug) => locations.find((location) => location.slug === slug)?.name ?? slug
      ),
    [locations, selectedLocations]
  );

  const selectedDurationLabels = useMemo(
    () =>
      selectedDurations.map(
        (value) => DURATION_OPTIONS.find((option) => option.value === value)?.label ?? value
      ),
    [selectedDurations]
  );

  const cruiseCategorySlugs = useMemo(
    () =>
      categories
        .filter((category) =>
          /cruise|sunset|dinner|bosphorus/i.test(`${category.name} ${category.slug}`)
        )
        .map((category) => category.slug),
    [categories]
  );

  const resultsCopy = useMemo(() => {
    const resultCount = initialTours.length;
    const contextTokens = [
      ...(searchTerm ? [`"${searchTerm}"`] : []),
      ...selectedCategoryLabels,
      ...selectedLocationLabels,
      ...selectedDurationLabels,
    ];

    const contextLine = formatContextLine(contextTokens);
    const title = buildResultsTitle(
      resultCount,
      searchTerm,
      selectedCategoryLabels,
      selectedLocationLabels
    );

    let subtitle =
      'Compare the best Istanbul cruises, yacht experiences, and city tours in one calm catalog.';

    if (searchTerm) {
      subtitle = `Compare timing, routes, and booking flexibility across the strongest matches for "${searchTerm}".`;
    } else if (selectedCategoryLabels.length === 1) {
      subtitle = `Review timing, route, and trust signals before you shortlist your favorite ${selectedCategoryLabels[0].toLowerCase()} option.`;
    } else if (selectedLocationLabels.length === 1) {
      subtitle = `Compare the strongest options around ${selectedLocationLabels[0]} with clearer pricing and faster shortlist scanning.`;
    }

    return {
      eyebrow: hasActiveFilters ? 'Filtered Istanbul Catalog' : 'Curated Istanbul Catalog',
      contextLine,
      title,
      subtitle,
    };
  }, [
    hasActiveFilters,
    initialTours.length,
    searchTerm,
    selectedCategoryLabels,
    selectedDurationLabels,
    selectedLocationLabels,
  ]);

  const activeFilterPills = useMemo(
    () => [
      ...(searchTerm.length > 0
        ? [
            {
              key: 'search',
              label: `Search: ${searchTerm}`,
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
      searchTerm,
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

  const removeLastFilter = activeFilterPills[activeFilterPills.length - 1]?.onRemove ?? null;

  const showBestSellers = useCallback(() => {
    setSearchQuery('');
    setDebouncedQuery('');
    setSelectedCategories([]);
    setSelectedLocations([]);
    setSelectedDurations([]);
    setMaxPrice(maxAvailablePrice);
    setSortBy('rating');
  }, [maxAvailablePrice]);

  const showCruises = useCallback(() => {
    setSearchQuery('');
    setDebouncedQuery('');
    setSelectedLocations([]);
    setSelectedDurations([]);
    setMaxPrice(maxAvailablePrice);
    setSortBy('recommended');
    setSelectedCategories(cruiseCategorySlugs);
  }, [cruiseCategorySlugs, maxAvailablePrice]);

  const liveCatalogMessage = isPending
    ? 'Updating catalog results.'
    : `${initialTours.length} ${initialTours.length === 1 ? 'tour is' : 'tours are'} ready to browse.`;

  return (
    <>
      <p className="sr-only" role="status" aria-live="polite">
        {liveCatalogMessage}
      </p>

      <div className="h-[var(--site-header-offset)]" />

      <ToursDiscoveryHeader />

      <FilterToolbar
        categories={categories}
        locations={locations}
        durationOptions={DURATION_OPTIONS}
        searchPlaceholder={searchPlaceholder}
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
        hasActiveFilters={hasActiveFilters}
        isRefreshing={isPending}
        resultCount={initialTours.length}
        sortOptions={sortOptions}
        sortBy={sortBy}
        setSortBy={setSortBy}
        onClearAll={clearAll}
      />

      <ToursResultsSection
        tours={initialTours}
        resultEyebrow={resultsCopy.eyebrow}
        resultContextLine={resultsCopy.contextLine}
        resultTitle={resultsCopy.title}
        resultSubtitle={resultsCopy.subtitle}
        hasActiveFilters={hasActiveFilters}
        activeFilterPills={activeFilterPills}
        onClearAll={clearAll}
        onRemoveLastFilter={removeLastFilter}
        onShowBestSellers={showBestSellers}
        onShowCruises={showCruises}
        isRefreshing={isPending}
        sortOptions={sortOptions}
        sortBy={sortBy}
        setSortBy={setSortBy}
        formatPrice={formatPrice}
        onVideoClick={(url, title) => {
          setActiveVideo(url);
          setActiveVideoTitle(title);
        }}
      />

      {activeVideo && (
        <ToursVideoModal
          videoUrl={activeVideo}
          videoTitle={activeVideoTitle}
          onClose={() => {
            setActiveVideo(null);
            setActiveVideoTitle(null);
          }}
        />
      )}
    </>
  );
}
