export type ToursPageFilters = {
  searchQuery: string;
  selectedCategories: string[];
  selectedLocations: string[];
  selectedDurations: string[];
  maxPrice: number;
  sortBy: string;
};

export const DEFAULT_MAX_PRICE = 500;

export function getEmbedUrl(url: string) {
  if (url.includes('youtube.com/watch?v=')) return url.replace('watch?v=', 'embed/');
  if (url.includes('youtu.be/')) return url.replace('youtu.be/', 'youtube.com/embed/');
  return url;
}

export function toggleValue(values: string[], value: string) {
  return values.includes(value) ? values.filter((entry) => entry !== value) : [...values, value];
}

export function buildQueryString(filters: ToursPageFilters, maxAvailablePrice: number) {
  const params = new URLSearchParams();

  if (filters.searchQuery.trim()) params.set('q', filters.searchQuery.trim());
  if (filters.selectedCategories.length > 0)
    params.set('category', filters.selectedCategories.join(','));
  if (filters.selectedLocations.length > 0)
    params.set('location', filters.selectedLocations.join(','));
  if (filters.selectedDurations.length > 0)
    params.set('duration', filters.selectedDurations.join(','));
  if (filters.maxPrice < maxAvailablePrice) params.set('maxPrice', String(filters.maxPrice));
  if (filters.sortBy !== 'recommended') params.set('sort', filters.sortBy);

  return params.toString();
}
