import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDiscoveryPreferences } from '@/stores/discoveryPreferences';
import type {
  HomeCategory,
  HomeDestination,
  HomeSearchSuggestion,
  HomeSearchSuggestionGroup,
  HomeTour,
} from '../types';

interface UseHomepageSearchInput {
  tours: HomeTour[];
  destinations: HomeDestination[];
  categories: HomeCategory[];
}

const TOP_SEARCHES: Array<{
  id: string;
  label: string;
  sublabel: string;
  searchValue: string;
  href: string;
}> = [
  {
    id: 'bosphorus',
    label: 'Bosphorus Cruises',
    sublabel: 'Top-rated waterfront classics',
    searchValue: 'bosphorus',
    href: '/tours?q=bosphorus',
  },
  {
    id: 'private-yacht',
    label: 'Private Yacht',
    sublabel: 'Premium private charter picks',
    searchValue: 'private yacht',
    href: '/tours?q=private yacht',
  },
  {
    id: 'dinner-cruise',
    label: 'Dinner Cruise',
    sublabel: 'Evening plans with instant booking',
    searchValue: 'dinner cruise',
    href: '/tours?q=dinner cruise',
  },
  {
    id: 'city-tour',
    label: 'City Tours',
    sublabel: 'Easy itineraries for first-timers',
    searchValue: 'city tour',
    href: '/tours?q=city tour',
  },
];

function includesQuery(values: Array<string | null | undefined>, normalized: string) {
  return values.some((value) => value?.toLowerCase().includes(normalized));
}

export function useHomepageSearch({ tours, destinations, categories }: UseHomepageSearchInput) {
  const router = useRouter();
  const { lastSearch, recentSearches, setLastSearch } = useDiscoveryPreferences();
  const searchRef = useRef<HTMLDivElement | null>(null);
  const [query, setQuery] = useState(lastSearch);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    setQuery(lastSearch);
  }, [lastSearch]);

  const topSearchSuggestions = useMemo<HomeSearchSuggestion[]>(
    () =>
      TOP_SEARCHES.map((entry) => ({
        id: `top-search-${entry.id}`,
        type: 'top-search',
        label: entry.label,
        sublabel: entry.sublabel,
        href: entry.href,
        searchValue: entry.searchValue,
      })),
    []
  );

  const recentSearchSuggestions = useMemo<HomeSearchSuggestion[]>(
    () =>
      recentSearches.map((term) => ({
        id: `recent-${term}`,
        type: 'recent',
        label: term,
        sublabel: 'Recent search',
        href: `/tours?q=${encodeURIComponent(term)}`,
        searchValue: term,
      })),
    [recentSearches]
  );

  const { suggestionGroups, showEmptyState } = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    if (normalized.length < 2) {
      const groups: HomeSearchSuggestionGroup[] = [];
      if (recentSearchSuggestions.length > 0) {
        groups.push({ id: 'recent', items: recentSearchSuggestions.slice(0, 4) });
      }
      groups.push({ id: 'top-searches', items: topSearchSuggestions });
      return { suggestionGroups: groups, showEmptyState: false };
    }

    const destinationMatches: HomeSearchSuggestion[] = destinations
      .filter((destination) => includesQuery([destination.name, destination.country], normalized))
      .slice(0, 4)
      .map((destination) => ({
        id: `destination-${destination.id}`,
        type: 'destination',
        label: destination.name,
        sublabel: destination.country || 'Destination',
        href: `/tours?q=${encodeURIComponent(destination.name)}`,
        searchValue: destination.name,
        image: destination.image,
      }));

    const categoryMatches: HomeSearchSuggestion[] = categories
      .filter((category) => includesQuery([category.name, category.slug], normalized))
      .slice(0, 4)
      .map((category) => ({
        id: `category-${category.id}`,
        type: 'category',
        label: category.name,
        sublabel: 'Category',
        href: category.slug
          ? `/tours?category=${encodeURIComponent(category.slug)}`
          : `/tours?q=${encodeURIComponent(category.name)}`,
        searchValue: category.name,
      }));

    const tourMatches: HomeSearchSuggestion[] = tours
      .filter((tour) =>
        includesQuery(
          [
            tour.title,
            tour.location?.name,
            tour.category?.name,
            tour.location?.slug,
            tour.category?.slug,
          ],
          normalized
        )
      )
      .slice(0, 6)
      .map((tour) => ({
        id: `tour-${tour.id}`,
        type: 'tour',
        label: tour.title,
        sublabel: tour.location?.name || tour.category?.name || 'Experience',
        href: `/tours/${tour.slug || tour.id}`,
        searchValue: tour.title,
        image: tour.mainImage,
      }));

    const primaryGroups = [
      { id: 'destinations', items: destinationMatches },
      { id: 'categories', items: categoryMatches },
      { id: 'tours', items: tourMatches },
    ] satisfies HomeSearchSuggestionGroup[];

    const filteredPrimaryGroups = primaryGroups.filter((group) => group.items.length > 0);

    if (filteredPrimaryGroups.length > 0) {
      return { suggestionGroups: filteredPrimaryGroups, showEmptyState: false };
    }

    const fallbackGroups: HomeSearchSuggestionGroup[] = [];
    if (recentSearchSuggestions.length > 0) {
      fallbackGroups.push({ id: 'recent', items: recentSearchSuggestions.slice(0, 3) });
    }
    fallbackGroups.push({ id: 'top-searches', items: topSearchSuggestions });

    return { suggestionGroups: fallbackGroups, showEmptyState: true };
  }, [categories, destinations, query, recentSearchSuggestions, topSearchSuggestions, tours]);

  const suggestions = useMemo<HomeSearchSuggestion[]>(
    () => suggestionGroups.flatMap((group) => group.items),
    [suggestionGroups]
  );

  useEffect(() => {
    setActiveIndex((current) => {
      if (suggestions.length === 0) return -1;
      return current > suggestions.length - 1 ? suggestions.length - 1 : current;
    });
  }, [suggestions]);

  const submitSearch = useCallback(
    (value?: string) => {
      const finalQuery = (value ?? query).trim();
      setOpen(false);
      setActiveIndex(-1);
      setLastSearch(finalQuery);
      if (finalQuery) {
        router.push(`/tours?q=${encodeURIComponent(finalQuery)}`);
      } else {
        router.push('/tours');
      }
    },
    [query, router, setLastSearch]
  );

  const pickSuggestion = useCallback(
    (suggestion: HomeSearchSuggestion) => {
      const nextQuery = suggestion.searchValue ?? suggestion.label;
      setQuery(nextQuery);
      setOpen(false);
      setActiveIndex(-1);
      setLastSearch(nextQuery);
      router.push(suggestion.href);
    },
    [router, setLastSearch]
  );

  const onInputKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (!open) setOpen(true);
        if (suggestions.length > 0) {
          setActiveIndex((index) => Math.min(index + 1, suggestions.length - 1));
        }
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (!open) setOpen(true);
        if (suggestions.length > 0) {
          setActiveIndex((index) => (index <= 0 ? suggestions.length - 1 : index - 1));
        }
        return;
      }

      if (!open || suggestions.length === 0) {
        if (event.key === 'Enter') {
          event.preventDefault();
          submitSearch();
        }
        return;
      }

      if (event.key === 'Escape') {
        setOpen(false);
        setActiveIndex(-1);
        return;
      }

      if (event.key === 'Enter') {
        event.preventDefault();
        if (activeIndex >= 0) {
          pickSuggestion(suggestions[activeIndex]);
        } else {
          submitSearch();
        }
      }
    },
    [activeIndex, open, pickSuggestion, submitSearch, suggestions]
  );

  return {
    searchRef,
    query,
    open,
    activeIndex,
    suggestions,
    suggestionGroups,
    showEmptyState,
    topSearchSuggestions,
    setQuery,
    setOpen,
    setActiveIndex,
    submitSearch,
    pickSuggestion,
    onInputKeyDown,
  };
}
