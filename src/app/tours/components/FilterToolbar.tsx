import type { Dispatch, RefObject, SetStateAction } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import type { ListingCategory, ListingLocation } from '../ToursPageClient';
import { toggleValue } from '../tourUtils';
import { CheckItem } from './CheckItem';
import { DropdownPanel } from './DropdownPanel';
import { SortSelector } from './SortSelector';

type DurationOption = {
  value: string;
  label: string;
};

type SortOption = {
  value: string;
  label: string;
};

type FilterToolbarProps = {
  filterBarRef: RefObject<HTMLDivElement | null>;
  resultCount: number;
  categories: ListingCategory[];
  locations: ListingLocation[];
  durationOptions: DurationOption[];
  sortOptions: SortOption[];
  searchPlaceholder: string;
  openDropdown: string | null;
  setOpenDropdown: Dispatch<SetStateAction<string | null>>;
  selectedCategories: string[];
  setSelectedCategories: Dispatch<SetStateAction<string[]>>;
  selectedLocations: string[];
  setSelectedLocations: Dispatch<SetStateAction<string[]>>;
  selectedDurations: string[];
  setSelectedDurations: Dispatch<SetStateAction<string[]>>;
  maxAvailablePrice: number;
  maxPrice: number;
  setMaxPrice: Dispatch<SetStateAction<number>>;
  formatPrice: (price: number) => string;
  searchQuery: string;
  setSearchQuery: Dispatch<SetStateAction<string>>;
  sortBy: string;
  setSortBy: Dispatch<SetStateAction<string>>;
  hasActiveFilters: boolean;
  onClearAll: () => void;
};

export function FilterToolbar({
  filterBarRef,
  resultCount,
  categories,
  locations,
  durationOptions,
  sortOptions,
  searchPlaceholder,
  openDropdown,
  setOpenDropdown,
  selectedCategories,
  setSelectedCategories,
  selectedLocations,
  setSelectedLocations,
  selectedDurations,
  setSelectedDurations,
  maxAvailablePrice,
  maxPrice,
  setMaxPrice,
  formatPrice,
  searchQuery,
  setSearchQuery,
  sortBy,
  setSortBy,
  hasActiveFilters,
  onClearAll,
}: FilterToolbarProps) {
  const filterButtonClass = (key: string, activeCount: number) =>
    [
      'inline-flex items-center gap-1.5 rounded-full border px-[1.1rem] py-[0.55rem]',
      'cursor-pointer whitespace-nowrap text-[0.88rem] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/60 focus-visible:ring-offset-2',
      activeCount > 0
        ? 'border-navy-mid bg-navy-mid text-white hover:bg-navy-mid/90'
        : openDropdown === key
          ? 'border-gray-800 bg-white text-gray-800 hover:border-gray-900'
          : 'border-[#d0d0d0] bg-white text-gray-800 hover:border-gray-400 hover:bg-slate-50',
    ].join(' ');

  const toggleDropdown = (key: string) => {
    setOpenDropdown((prev) => (prev === key ? null : key));
  };

  return (
    <div
      ref={filterBarRef}
      className="sticky top-[70px] z-[200] border-b border-gray-200 bg-white py-2.5"
    >
      <div className="container">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <button
              type="button"
              aria-expanded={openDropdown === 'category'}
              onClick={() => toggleDropdown('category')}
              className={filterButtonClass('category', selectedCategories.length)}
            >
              Category
              {selectedCategories.length > 0 ? (
                <span className="bg-teal flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[0.75rem] font-extrabold text-white">
                  {selectedCategories.length}
                </span>
              ) : (
                <ChevronDown
                  size={14}
                  aria-hidden="true"
                  className={`transition-transform duration-200 ${openDropdown === 'category' ? 'rotate-180' : ''}`}
                />
              )}
            </button>
            {openDropdown === 'category' && (
              <DropdownPanel
                onClose={() => setOpenDropdown(null)}
                onReset={() => setSelectedCategories([])}
                count={resultCount}
              >
                {categories.map((category) => (
                  <CheckItem
                    key={category.id}
                    label={`${category.name} (${category.count})`}
                    checked={selectedCategories.includes(category.slug)}
                    onChange={() =>
                      setSelectedCategories((current) => toggleValue(current, category.slug))
                    }
                  />
                ))}
              </DropdownPanel>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              aria-expanded={openDropdown === 'duration'}
              onClick={() => toggleDropdown('duration')}
              className={filterButtonClass('duration', selectedDurations.length)}
            >
              Duration
              {selectedDurations.length > 0 ? (
                <span className="bg-teal flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[0.75rem] font-extrabold text-white">
                  {selectedDurations.length}
                </span>
              ) : (
                <ChevronDown
                  size={14}
                  aria-hidden="true"
                  className={`transition-transform duration-200 ${openDropdown === 'duration' ? 'rotate-180' : ''}`}
                />
              )}
            </button>
            {openDropdown === 'duration' && (
              <DropdownPanel
                onClose={() => setOpenDropdown(null)}
                onReset={() => setSelectedDurations([])}
                count={resultCount}
              >
                {durationOptions.map((option) => (
                  <CheckItem
                    key={option.value}
                    label={option.label}
                    checked={selectedDurations.includes(option.value)}
                    onChange={() =>
                      setSelectedDurations((current) => toggleValue(current, option.value))
                    }
                  />
                ))}
              </DropdownPanel>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              aria-expanded={openDropdown === 'location'}
              onClick={() => toggleDropdown('location')}
              className={filterButtonClass('location', selectedLocations.length)}
            >
              Location
              {selectedLocations.length > 0 ? (
                <span className="bg-teal flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[0.75rem] font-extrabold text-white">
                  {selectedLocations.length}
                </span>
              ) : (
                <ChevronDown
                  size={14}
                  aria-hidden="true"
                  className={`transition-transform duration-200 ${openDropdown === 'location' ? 'rotate-180' : ''}`}
                />
              )}
            </button>
            {openDropdown === 'location' && (
              <DropdownPanel
                onClose={() => setOpenDropdown(null)}
                onReset={() => setSelectedLocations([])}
                count={resultCount}
              >
                {locations.map((location) => (
                  <CheckItem
                    key={location.id}
                    label={`${location.name} (${location.count})`}
                    checked={selectedLocations.includes(location.slug)}
                    onChange={() =>
                      setSelectedLocations((current) => toggleValue(current, location.slug))
                    }
                  />
                ))}
              </DropdownPanel>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              aria-expanded={openDropdown === 'price'}
              onClick={() => toggleDropdown('price')}
              className={filterButtonClass('price', maxPrice < maxAvailablePrice ? 1 : 0)}
            >
              Max Price{maxPrice < maxAvailablePrice ? `: ${formatPrice(maxPrice)}` : ''}
              {maxPrice >= maxAvailablePrice && (
                <ChevronDown
                  size={14}
                  aria-hidden="true"
                  className={`transition-transform duration-200 ${openDropdown === 'price' ? 'rotate-180' : ''}`}
                />
              )}
            </button>
            {openDropdown === 'price' && (
              <DropdownPanel
                onClose={() => setOpenDropdown(null)}
                onReset={() => setMaxPrice(maxAvailablePrice)}
                count={resultCount}
              >
                <div className="px-2 pt-1 pb-2">
                  <div className="mb-3 flex justify-between">
                    <span className="text-[0.85rem] text-gray-500">Up to</span>
                    <span className="text-navy-mid text-[0.95rem] font-extrabold">
                      {formatPrice(maxPrice)}
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="Maximum price"
                    aria-valuetext={formatPrice(maxPrice)}
                    min={0}
                    max={maxAvailablePrice}
                    value={maxPrice}
                    onChange={(event) => setMaxPrice(Number(event.target.value))}
                    className="accent-teal w-full"
                  />
                  <div className="mt-1.5 flex justify-between">
                    <span className="text-[0.75rem] text-gray-300">{formatPrice(0)}</span>
                    <span className="text-[0.75rem] text-gray-300">
                      {formatPrice(maxAvailablePrice)}
                    </span>
                  </div>
                </div>
              </DropdownPanel>
            )}
          </div>

          <div className="h-7 w-px shrink-0 bg-gray-200" />

          <div className="relative max-w-[360px] flex-1">
            <Search
              size={15}
              aria-hidden="true"
              className="absolute top-1/2 left-3 -translate-y-1/2 text-gray-300"
            />
            <input
              type="text"
              aria-label="Search tours"
              name="tour-search"
              autoComplete="off"
              placeholder={searchPlaceholder}
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              className="focus-visible:ring-teal/60 w-full rounded-full border border-[#e0e0e0] bg-[#fafafa] py-[0.55rem] pr-4 pl-9 text-[0.88rem] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            />
          </div>

          <SortSelector value={sortBy} onChange={setSortBy} options={sortOptions} />

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearAll}
              className="focus-visible:ring-teal/60 flex items-center gap-1 rounded-full border border-[#e0e0e0] bg-white px-4 py-[0.55rem] text-[0.83rem] font-semibold whitespace-nowrap text-gray-400 transition-colors hover:border-gray-400 hover:text-gray-600 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              <X size={13} aria-hidden="true" /> Clear all
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
