import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDiscoveryPreferences } from '@/context/DiscoveryPreferencesContext';
import type { HomeDestination, HomeSearchSuggestion, HomeTour } from '../types';

interface UseHomepageSearchInput {
  tours: HomeTour[];
  destinations: HomeDestination[];
}

export function useHomepageSearch({ tours, destinations }: UseHomepageSearchInput) {
  const router = useRouter();
  const { lastSearch, setLastSearch } = useDiscoveryPreferences();
  const searchRef = useRef<HTMLDivElement | null>(null);
  const [query, setQuery] = useState(lastSearch);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    setQuery(lastSearch);
  }, [lastSearch]);

  const suggestions = useMemo<HomeSearchSuggestion[]>(() => {
    const normalized = query.trim().toLowerCase();
    if (normalized.length < 2) return [];

    const destinationMatches: HomeSearchSuggestion[] = destinations
      .filter((destination) => destination.name.toLowerCase().includes(normalized))
      .slice(0, 4)
      .map((destination) => ({
        id: `destination-${destination.id}`,
        type: 'destination',
        label: destination.name,
        sublabel: destination.country || 'Destination',
        href: `/tours?location=${encodeURIComponent(destination.name)}`,
        image: destination.image,
      }));

    const tourMatches: HomeSearchSuggestion[] = tours
      .filter((tour) => {
        const location = tour.location?.name.toLowerCase() || '';
        return (
          tour.title.toLowerCase().includes(normalized) ||
          location.includes(normalized)
        );
      })
      .slice(0, 6)
      .map((tour) => ({
        id: `tour-${tour.id}`,
        type: 'tour',
        label: tour.title,
        sublabel: tour.location?.name || 'Experience',
        href: `/tours/${tour.slug || tour.id}`,
        image: tour.mainImage,
      }));

    return [...destinationMatches, ...tourMatches].slice(0, 8);
  }, [destinations, query, tours]);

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
    [query, router]
  );

  const pickSuggestion = useCallback(
    (suggestion: HomeSearchSuggestion) => {
      setQuery(suggestion.label);
      setOpen(false);
      setActiveIndex(-1);
      setLastSearch(suggestion.label);
      router.push(suggestion.href);
    },
    [router, setLastSearch]
  );

  const onInputKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (!open || suggestions.length === 0) {
        if (event.key === 'Enter') {
          event.preventDefault();
          submitSearch();
        }
        return;
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((index) => Math.min(index + 1, suggestions.length - 1));
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((index) => Math.max(index - 1, -1));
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

  useEffect(() => {
    const closeOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };

    document.addEventListener('mousedown', closeOutside);
    return () => document.removeEventListener('mousedown', closeOutside);
  }, []);

  return {
    searchRef,
    query,
    open,
    activeIndex,
    suggestions,
    setQuery,
    setOpen,
    setActiveIndex,
    submitSearch,
    pickSuggestion,
    onInputKeyDown,
  };
}
