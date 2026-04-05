import type { Dispatch, RefObject, SetStateAction } from 'react';
import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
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
    cn(
      'h-11 justify-between rounded-full border px-4 text-sm font-semibold shadow-none',
      activeCount > 0
        ? 'border-primary/15 bg-primary text-primary-foreground hover:bg-primary/92'
        : openDropdown === key
          ? 'border-foreground/15 bg-background text-foreground'
          : 'border-border/70 bg-background/80 text-foreground hover:bg-muted/70'
    );

  const toggleDropdown = (key: string) => {
    setOpenDropdown((prev) => (prev === key ? null : key));
  };

  return (
    <div
      ref={filterBarRef}
      className="border-border/60 bg-background/88 sticky top-[70px] z-[200] border-b py-3 backdrop-blur-xl"
    >
      <div className="container">
        <div className="flex flex-col gap-3">
          <div className="hidden items-center justify-between gap-4 lg:flex">
            <div className="text-muted-foreground inline-flex items-center gap-2 text-xs font-semibold tracking-[0.16em] uppercase">
              <SlidersHorizontal aria-hidden="true" className="size-3.5" />
              Refine your route
            </div>
            <p className="text-muted-foreground text-sm">
              <span className="text-foreground font-semibold">{resultCount}</span> experiences live
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Button
                type="button"
                aria-expanded={openDropdown === 'category'}
                onClick={() => toggleDropdown('category')}
                variant="outline"
                pill
                className={filterButtonClass('category', selectedCategories.length)}
              >
                <span>Category</span>
                {selectedCategories.length > 0 ? (
                  <Badge
                    variant="secondary"
                    className="min-w-5 rounded-full border-0 bg-white/18 px-1.5 py-0 text-[0.7rem] font-bold text-current"
                  >
                    {selectedCategories.length}
                  </Badge>
                ) : (
                  <ChevronDown
                    size={14}
                    aria-hidden="true"
                    className={cn(
                      'transition-transform duration-200',
                      openDropdown === 'category' && 'rotate-180'
                    )}
                  />
                )}
              </Button>
              {openDropdown === 'category' ? (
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
              ) : null}
            </div>

            <div className="relative">
              <Button
                type="button"
                aria-expanded={openDropdown === 'duration'}
                onClick={() => toggleDropdown('duration')}
                variant="outline"
                pill
                className={filterButtonClass('duration', selectedDurations.length)}
              >
                <span>Duration</span>
                {selectedDurations.length > 0 ? (
                  <Badge
                    variant="secondary"
                    className="min-w-5 rounded-full border-0 bg-white/18 px-1.5 py-0 text-[0.7rem] font-bold text-current"
                  >
                    {selectedDurations.length}
                  </Badge>
                ) : (
                  <ChevronDown
                    size={14}
                    aria-hidden="true"
                    className={cn(
                      'transition-transform duration-200',
                      openDropdown === 'duration' && 'rotate-180'
                    )}
                  />
                )}
              </Button>
              {openDropdown === 'duration' ? (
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
              ) : null}
            </div>

            <div className="relative">
              <Button
                type="button"
                aria-expanded={openDropdown === 'location'}
                onClick={() => toggleDropdown('location')}
                variant="outline"
                pill
                className={filterButtonClass('location', selectedLocations.length)}
              >
                <span>Location</span>
                {selectedLocations.length > 0 ? (
                  <Badge
                    variant="secondary"
                    className="min-w-5 rounded-full border-0 bg-white/18 px-1.5 py-0 text-[0.7rem] font-bold text-current"
                  >
                    {selectedLocations.length}
                  </Badge>
                ) : (
                  <ChevronDown
                    size={14}
                    aria-hidden="true"
                    className={cn(
                      'transition-transform duration-200',
                      openDropdown === 'location' && 'rotate-180'
                    )}
                  />
                )}
              </Button>
              {openDropdown === 'location' ? (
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
              ) : null}
            </div>

            <div className="relative">
              <Button
                type="button"
                aria-expanded={openDropdown === 'price'}
                onClick={() => toggleDropdown('price')}
                variant="outline"
                pill
                className={filterButtonClass('price', maxPrice < maxAvailablePrice ? 1 : 0)}
              >
                <span>Max {maxPrice < maxAvailablePrice ? formatPrice(maxPrice) : 'Price'}</span>
                {maxPrice >= maxAvailablePrice ? (
                  <ChevronDown
                    size={14}
                    aria-hidden="true"
                    className={cn(
                      'transition-transform duration-200',
                      openDropdown === 'price' && 'rotate-180'
                    )}
                  />
                ) : null}
              </Button>
              {openDropdown === 'price' ? (
                <DropdownPanel
                  onClose={() => setOpenDropdown(null)}
                  onReset={() => setMaxPrice(maxAvailablePrice)}
                  count={resultCount}
                >
                  <div className="px-2 pt-1 pb-2">
                    <div className="mb-3 flex justify-between">
                      <span className="text-muted-foreground text-sm">Up to</span>
                      <span className="text-foreground text-sm font-extrabold">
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
                      className="accent-primary w-full"
                    />
                    <div className="mt-1.5 flex justify-between">
                      <span className="text-muted-foreground text-xs">{formatPrice(0)}</span>
                      <span className="text-muted-foreground text-xs">
                        {formatPrice(maxAvailablePrice)}
                      </span>
                    </div>
                  </div>
                </DropdownPanel>
              ) : null}
            </div>

            <Separator orientation="vertical" className="hidden h-8 sm:block" />

            <div className="relative min-w-[220px] flex-1">
              <Search
                size={15}
                aria-hidden="true"
                className="text-muted-foreground absolute top-1/2 left-4 -translate-y-1/2"
              />
              <Input
                type="text"
                aria-label="Search tours"
                name="tour-search"
                autoComplete="off"
                placeholder={searchPlaceholder}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="border-border/70 bg-background/80 h-11 rounded-full pr-4 pl-10 text-sm shadow-none"
              />
            </div>

            <SortSelector value={sortBy} onChange={setSortBy} options={sortOptions} />

            {hasActiveFilters ? (
              <Button
                type="button"
                onClick={onClearAll}
                variant="ghost"
                pill
                className="text-muted-foreground hover:bg-muted/80 hover:text-foreground h-11 shrink-0 border border-transparent px-4 text-sm font-semibold whitespace-nowrap"
              >
                <X size={13} aria-hidden="true" />
                Clear all
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
