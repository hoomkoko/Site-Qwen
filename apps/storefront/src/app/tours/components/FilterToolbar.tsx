'use client';

import { useId, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { ArrowUpDown, Check, ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import type { ListingCategory, ListingLocation } from '../ToursPageClient';
import { toggleValue } from '../tourUtils';
import { CheckItem } from './CheckItem';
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
  categories: ListingCategory[];
  locations: ListingLocation[];
  durationOptions: DurationOption[];
  searchPlaceholder: string;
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
  hasActiveFilters: boolean;
  isRefreshing: boolean;
  resultCount: number;
  sortOptions: SortOption[];
  sortBy: string;
  setSortBy: Dispatch<SetStateAction<string>>;
  onClearAll: () => void;
};

type DesktopFilterKey = 'category' | 'duration' | 'location' | 'price';

type FacetOption = {
  value: string;
  label: string;
  count?: number;
};

type FilterPanelProps = {
  title: string;
  description: string;
  onReset: () => void;
  children: ReactNode;
};

function FilterPanel({ title, description, onReset, children }: FilterPanelProps) {
  return (
    <div className="flex flex-col">
      <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-2.5">
        <div className="min-w-0">
          <h3 className="text-foreground text-[0.72rem] font-semibold tracking-[0.16em] uppercase">
            {title}
          </h3>
          <p className="text-muted-foreground mt-1 text-[0.82rem] leading-5 text-pretty">
            {description}
          </p>
        </div>
        <Button
          type="button"
          onClick={onReset}
          variant="ghost"
          size="sm"
          pill
          className="text-muted-foreground hover:text-foreground h-8 shrink-0 px-2.5 text-[0.7rem] font-semibold tracking-[0.14em] uppercase hover:bg-transparent"
        >
          Reset
        </Button>
      </div>
      <Separator />
      <ScrollArea className="max-h-64">
        <div className="flex flex-col gap-3 p-4 pt-3">{children}</div>
      </ScrollArea>
    </div>
  );
}

type FacetCommandPanelProps = {
  title: string;
  description: string;
  options: FacetOption[];
  selectedValues: string[];
  onToggle: (value: string) => void;
  onReset: () => void;
  emptyText: string;
  searchPlaceholder?: string;
};

function FacetCommandPanel({
  title,
  description,
  options,
  selectedValues,
  onToggle,
  onReset,
  emptyText,
  searchPlaceholder,
}: FacetCommandPanelProps) {
  return (
    <div className="flex flex-col">
      <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-2.5">
        <div className="min-w-0">
          <h3 className="text-foreground text-[0.72rem] font-semibold tracking-[0.16em] uppercase">
            {title}
          </h3>
          <p className="text-muted-foreground mt-1 text-[0.82rem] leading-5 text-pretty">
            {description}
          </p>
        </div>
        <Button
          type="button"
          onClick={onReset}
          variant="ghost"
          size="sm"
          pill
          className="text-muted-foreground hover:text-foreground h-8 shrink-0 px-2.5 text-[0.7rem] font-semibold tracking-[0.14em] uppercase hover:bg-transparent"
        >
          Reset
        </Button>
      </div>
      <Separator />
      <Command className="bg-transparent">
        {searchPlaceholder ? (
          <CommandInput placeholder={searchPlaceholder} className="h-10 py-2.5 text-sm" />
        ) : null}
        <CommandList className="max-h-64 px-2 py-2">
          <CommandEmpty className="text-muted-foreground py-8 text-sm">{emptyText}</CommandEmpty>
          <CommandGroup className="p-0.5">
            {options.map((option) => {
              const selected = selectedValues.includes(option.value);

              return (
                <CommandItem
                  key={option.value}
                  value={`${option.label} ${option.value}`}
                  onSelect={() => onToggle(option.value)}
                  className="data-[selected=true]:bg-primary/8 data-[selected=true]:text-foreground data-[selected=true]:border-primary/10 hover:bg-accent/60 min-h-10 cursor-pointer rounded-xl border border-transparent px-3 py-2"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'border-border/70 bg-background flex size-4 shrink-0 items-center justify-center rounded-[5px] border',
                      selected && 'border-primary bg-primary text-primary-foreground'
                    )}
                  >
                    <Check
                      aria-hidden="true"
                      className={cn('size-3', selected ? 'opacity-100' : 'opacity-0')}
                    />
                  </span>
                  <span
                    className={cn(
                      'min-w-0 flex-1 text-sm leading-5 break-words',
                      selected ? 'text-foreground font-semibold' : 'text-foreground font-medium'
                    )}
                  >
                    {option.label}
                  </span>
                  {typeof option.count === 'number' ? (
                    <span className="text-muted-foreground shrink-0 text-xs font-semibold tabular-nums">
                      {option.count}
                      <span className="sr-only"> matching tours</span>
                    </span>
                  ) : null}
                </CommandItem>
              );
            })}
          </CommandGroup>
        </CommandList>
      </Command>
    </div>
  );
}

type MobileFilterSectionProps = {
  title: string;
  description: string;
  children: ReactNode;
};

function MobileFilterSection({ title, description, children }: MobileFilterSectionProps) {
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h3 className="text-foreground text-sm font-semibold">{title}</h3>
        <p className="text-muted-foreground mt-1 text-xs leading-5">{description}</p>
      </div>
      <div className="flex flex-col gap-2.5">{children}</div>
    </section>
  );
}

export function FilterToolbar({
  categories,
  locations,
  durationOptions,
  searchPlaceholder,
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
  hasActiveFilters,
  isRefreshing,
  resultCount,
  sortOptions,
  sortBy,
  setSortBy,
  onClearAll,
}: FilterToolbarProps) {
  const [openDesktopFilter, setOpenDesktopFilter] = useState<DesktopFilterKey | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [mobileSortOpen, setMobileSortOpen] = useState(false);
  const searchFieldId = useId();
  const categoryOptions = [...categories]
    .sort((left, right) => right.count - left.count || left.name.localeCompare(right.name))
    .map((category) => ({
      value: category.slug,
      label: category.name,
      count: category.count,
    }));
  const locationOptions = [...locations]
    .sort((left, right) => right.count - left.count || left.name.localeCompare(right.name))
    .map((location) => ({
      value: location.slug,
      label:
        location.country && location.country !== location.name
          ? `${location.name}, ${location.country}`
          : location.name,
      count: location.count,
    }));
  const durationFacetOptions = durationOptions.map((option) => ({
    value: option.value,
    label: option.label,
  }));

  const totalAppliedFilters =
    selectedCategories.length +
    selectedLocations.length +
    selectedDurations.length +
    (maxPrice < maxAvailablePrice ? 1 : 0);

  const filterButtonClass = (key: DesktopFilterKey, activeCount: number) =>
    cn(
      'tours-filter-button',
      'h-10 justify-between gap-2 rounded-full border px-3.5 text-sm font-medium shadow-none',
      activeCount > 0
        ? 'border-primary/20 bg-primary/8 text-primary hover:bg-primary/12'
        : openDesktopFilter === key
          ? 'border-foreground/12 bg-background text-foreground'
          : 'border-border/70 bg-background/88 text-foreground hover:bg-muted/55'
    );

  const getFilterTriggerAriaLabel = (label: string, activeCount: number) =>
    activeCount > 0 ? `${label} filter, ${activeCount} selected` : `${label} filter`;

  const renderFilterCounter = (count: number, key: DesktopFilterKey) =>
    count > 0 ? (
      <Badge
        variant="secondary"
        aria-hidden="true"
        className="min-w-5 rounded-full border-0 bg-current/10 px-1.5 py-0 text-[0.7rem] font-bold text-current"
      >
        {count}
      </Badge>
    ) : (
      <ChevronDown
        size={14}
        aria-hidden="true"
        className={cn(
          'transition-transform duration-200',
          openDesktopFilter === key && 'rotate-180'
        )}
      />
    );

  const priceFilterActive = maxPrice < maxAvailablePrice;
  const resultCountLabel = `${resultCount} ${resultCount === 1 ? 'tour' : 'tours'}`;

  const findCategoryMatch = (...keywords: string[]) =>
    categories.find((category) => {
      const haystack = `${category.slug} ${category.name}`.toLowerCase();
      return keywords.some((keyword) => haystack.includes(keyword));
    });

  const sunsetCategory = findCategoryMatch('sunset');
  const privateYachtCategory = findCategoryMatch('private yacht', 'private', 'yacht');
  const dinnerCategory = findCategoryMatch('dinner');
  const cityToursCategory = findCategoryMatch('city');

  const quickChipClassName = (active: boolean) =>
    cn(
      'h-9 rounded-full border px-3.5 text-sm font-medium shadow-none transition-colors',
      active
        ? 'border-primary/25 bg-primary/10 text-foreground hover:bg-primary/14'
        : 'border-border/60 bg-background/90 text-muted-foreground hover:border-border hover:bg-muted/55 hover:text-foreground'
    );

  const quickChips = [
    {
      key: 'best-sellers',
      label: 'Best Sellers',
      active: sortBy === 'rating',
      onSelect: () => setSortBy((current) => (current === 'rating' ? 'recommended' : 'rating')),
    },
    ...(sunsetCategory
      ? [
          {
            key: 'sunset-cruises',
            label: 'Sunset Cruises',
            active: selectedCategories.includes(sunsetCategory.slug),
            onSelect: () =>
              setSelectedCategories((current) =>
                current.length === 1 && current.includes(sunsetCategory.slug)
                  ? []
                  : [sunsetCategory.slug]
              ),
          },
        ]
      : []),
    ...(privateYachtCategory
      ? [
          {
            key: 'private-yachts',
            label: 'Private Yachts',
            active: selectedCategories.includes(privateYachtCategory.slug),
            onSelect: () =>
              setSelectedCategories((current) =>
                current.length === 1 && current.includes(privateYachtCategory.slug)
                  ? []
                  : [privateYachtCategory.slug]
              ),
          },
        ]
      : []),
    ...(dinnerCategory
      ? [
          {
            key: 'dinner-cruises',
            label: 'Dinner Cruises',
            active: selectedCategories.includes(dinnerCategory.slug),
            onSelect: () =>
              setSelectedCategories((current) =>
                current.length === 1 && current.includes(dinnerCategory.slug)
                  ? []
                  : [dinnerCategory.slug]
              ),
          },
        ]
      : []),
    ...(cityToursCategory
      ? [
          {
            key: 'city-tours',
            label: 'City Tours',
            active: selectedCategories.includes(cityToursCategory.slug),
            onSelect: () =>
              setSelectedCategories((current) =>
                current.length === 1 && current.includes(cityToursCategory.slug)
                  ? []
                  : [cityToursCategory.slug]
              ),
          },
        ]
      : []),
    {
      key: 'under-3-hours',
      label: 'Under 3 Hours',
      active: selectedDurations.includes('short'),
      onSelect: () =>
        setSelectedDurations((current) =>
          current.length === 1 && current.includes('short') ? [] : ['short']
        ),
    },
  ];

  const visibleQuickChips = quickChips.slice(0, 3);

  return (
    <div className="tours-toolbar site-header-sticky-offset border-border/60 bg-background/92 sticky z-[200] border-b py-2.5 backdrop-blur-lg lg:py-2">
      <div className="tours-toolbar__container sl-container sl-container--catalog">
        <div className="tours-toolbar__row flex flex-col gap-2.5 lg:gap-2">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-2">
            <div
              role="search"
              aria-label="Tour search"
              className="min-w-0 lg:w-52 lg:flex-none xl:w-60"
            >
              <Label htmlFor={searchFieldId} className="sr-only">
                Search
              </Label>
              <div className="relative">
                <Search
                  size={15}
                  aria-hidden="true"
                  className="text-muted-foreground absolute top-1/2 left-4 -translate-y-1/2"
                />
                <Input
                  id={searchFieldId}
                  type="search"
                  name="tour-search"
                  inputMode="search"
                  autoComplete="off"
                  placeholder={searchPlaceholder}
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  className="tours-toolbar__search-input border-border/70 bg-background/92 h-10 rounded-full pr-12 pl-10 text-sm shadow-none"
                />
                {searchQuery.trim() ? (
                  <Button
                    type="button"
                    aria-label="Clear search"
                    variant="ghost"
                    size="icon-sm"
                    pill
                    className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 size-7 -translate-y-1/2"
                    onClick={() => setSearchQuery('')}
                  >
                    <X aria-hidden="true" />
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="tours-toolbar__filters hidden items-center gap-2 lg:flex">
              <Popover
                open={openDesktopFilter === 'category'}
                onOpenChange={(open) => setOpenDesktopFilter(open ? 'category' : null)}
              >
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    aria-expanded={openDesktopFilter === 'category'}
                    aria-label={getFilterTriggerAriaLabel('Category', selectedCategories.length)}
                    variant="outline"
                    pill
                    className={filterButtonClass('category', selectedCategories.length)}
                  >
                    <span>Category</span>
                    {selectedCategories.length > 0 ? (
                      <span className="sr-only">{selectedCategories.length} selected</span>
                    ) : null}
                    {renderFilterCounter(selectedCategories.length, 'category')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  sideOffset={8}
                  className="border-border/70 bg-popover shadow-dropdown w-[300px] rounded-[24px] p-0"
                >
                  <FacetCommandPanel
                    title="Category"
                    description="Choose one or more experience types."
                    options={categoryOptions}
                    selectedValues={selectedCategories}
                    onToggle={(value) =>
                      setSelectedCategories((current) => toggleValue(current, value))
                    }
                    onReset={() => setSelectedCategories([])}
                    searchPlaceholder={'Search categories\u2026'}
                    emptyText="No categories match your search."
                  />
                </PopoverContent>
              </Popover>

              <Popover
                open={openDesktopFilter === 'location'}
                onOpenChange={(open) => setOpenDesktopFilter(open ? 'location' : null)}
              >
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    aria-expanded={openDesktopFilter === 'location'}
                    aria-label={getFilterTriggerAriaLabel('Location', selectedLocations.length)}
                    variant="outline"
                    pill
                    className={filterButtonClass('location', selectedLocations.length)}
                  >
                    <span>Location</span>
                    {selectedLocations.length > 0 ? (
                      <span className="sr-only">{selectedLocations.length} selected</span>
                    ) : null}
                    {renderFilterCounter(selectedLocations.length, 'location')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  sideOffset={8}
                  className="border-border/70 bg-popover shadow-dropdown w-[300px] rounded-[24px] p-0"
                >
                  <FacetCommandPanel
                    title="Location"
                    description="Focus on the area that fits your route."
                    options={locationOptions}
                    selectedValues={selectedLocations}
                    onToggle={(value) =>
                      setSelectedLocations((current) => toggleValue(current, value))
                    }
                    onReset={() => setSelectedLocations([])}
                    searchPlaceholder={'Search locations\u2026'}
                    emptyText="No locations match your search."
                  />
                </PopoverContent>
              </Popover>

              <Popover
                open={openDesktopFilter === 'duration'}
                onOpenChange={(open) => setOpenDesktopFilter(open ? 'duration' : null)}
              >
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    aria-expanded={openDesktopFilter === 'duration'}
                    aria-label={getFilterTriggerAriaLabel('Duration', selectedDurations.length)}
                    variant="outline"
                    pill
                    className={filterButtonClass('duration', selectedDurations.length)}
                  >
                    <span>Duration</span>
                    {selectedDurations.length > 0 ? (
                      <span className="sr-only">{selectedDurations.length} selected</span>
                    ) : null}
                    {renderFilterCounter(selectedDurations.length, 'duration')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  sideOffset={8}
                  className="border-border/70 bg-popover shadow-dropdown w-[300px] rounded-[24px] p-0"
                >
                  <FacetCommandPanel
                    title="Duration"
                    description="From quick outings to full-day itineraries."
                    options={durationFacetOptions}
                    selectedValues={selectedDurations}
                    onToggle={(value) =>
                      setSelectedDurations((current) => toggleValue(current, value))
                    }
                    onReset={() => setSelectedDurations([])}
                    emptyText="No duration filters are available."
                  />
                </PopoverContent>
              </Popover>

              <Popover
                open={openDesktopFilter === 'price'}
                onOpenChange={(open) => setOpenDesktopFilter(open ? 'price' : null)}
              >
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    aria-expanded={openDesktopFilter === 'price'}
                    aria-label={
                      priceFilterActive
                        ? `Price filter, maximum ${formatPrice(maxPrice)} selected`
                        : 'Price filter'
                    }
                    variant="outline"
                    pill
                    className={filterButtonClass('price', priceFilterActive ? 1 : 0)}
                  >
                    <span>Price</span>
                    {priceFilterActive ? (
                      <span className="sr-only">Maximum {formatPrice(maxPrice)} selected</span>
                    ) : null}
                    {renderFilterCounter(priceFilterActive ? 1 : 0, 'price')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  sideOffset={8}
                  className="border-border/70 bg-popover shadow-dropdown w-[300px] rounded-[24px] p-0"
                >
                  <FilterPanel
                    title="Price"
                    description="Set the maximum listing price."
                    onReset={() => setMaxPrice(maxAvailablePrice)}
                  >
                    <div className="px-1">
                      <div className="mb-3 flex justify-between gap-4">
                        <span className="text-muted-foreground text-sm">Up to</span>
                        <span className="text-foreground text-sm font-extrabold">
                          {formatPrice(maxPrice)}
                        </span>
                      </div>
                      <Slider
                        aria-label="Maximum price"
                        aria-valuetext={`Maximum price ${formatPrice(maxPrice)}`}
                        min={0}
                        max={maxAvailablePrice}
                        step={5}
                        value={[maxPrice]}
                        onValueChange={(value) => setMaxPrice(value[0] ?? maxPrice)}
                        className="[&_[role=slider]]:border-primary [&_[role=slider]]:bg-background [&_[data-slot='slider-range']]:bg-primary [&_[data-slot='slider-track']]:bg-primary/12 [&_[role=slider]]:size-5 [&_[role=slider]]:shadow-sm [&_[role=slider]]:ring-offset-2"
                      />
                      <div className="mt-1.5 flex justify-between">
                        <span className="text-muted-foreground text-xs">{formatPrice(0)}</span>
                        <span className="text-muted-foreground text-xs">
                          {formatPrice(maxAvailablePrice)}
                        </span>
                      </div>
                    </div>
                  </FilterPanel>
                </PopoverContent>
              </Popover>
            </div>

            <div className="ml-auto hidden items-center gap-2.5 lg:flex">
              <span
                role="status"
                aria-live="polite"
                className="text-muted-foreground text-sm font-medium tabular-nums"
              >
                {resultCountLabel}
              </span>
              <SortSelector value={sortBy} onChange={setSortBy} options={sortOptions} />
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={onClearAll}
                  className="text-muted-foreground hover:text-foreground flex items-center gap-1 px-1 text-sm font-semibold transition-colors"
                >
                  <X aria-hidden="true" className="size-3.5" />
                  Clear all
                </button>
              ) : null}
            </div>

            {hasActiveFilters ? (
              <Button
                type="button"
                onClick={onClearAll}
                variant="ghost"
                pill
                className="text-muted-foreground hover:bg-muted/70 hover:text-foreground h-10 shrink-0 border border-transparent px-4 text-sm font-semibold whitespace-nowrap lg:hidden"
              >
                <X aria-hidden="true" data-icon="inline-start" />
                Clear all
              </Button>
            ) : null}

            <div className="grid grid-cols-[minmax(0,1fr),auto,auto] gap-2 lg:hidden">
              <div
                role="status"
                aria-live="polite"
                className="border-border/70 bg-background/92 text-foreground flex h-10 items-center rounded-full border px-4 text-sm font-semibold shadow-none"
              >
                <span className="tabular-nums">{resultCount}</span>
                <span className="ml-1 truncate">
                  {resultCountLabel.split(' ').slice(1).join(' ')}
                </span>
              </div>

              <Sheet open={mobileSortOpen} onOpenChange={setMobileSortOpen}>
                <SheetTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    pill
                    className="border-border/70 bg-background/92 h-10 px-4 text-sm font-semibold"
                  >
                    <ArrowUpDown aria-hidden="true" data-icon="inline-start" />
                    Sort
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side="bottom"
                  className="border-border/70 flex h-[min(70dvh,520px)] flex-col gap-0 rounded-t-[28px] px-0 pb-0"
                >
                  <SheetHeader className="px-5 pt-5 pb-4 text-left">
                    <SheetTitle>Sort tours</SheetTitle>
                    <SheetDescription>Choose how the catalog is ordered.</SheetDescription>
                  </SheetHeader>
                  <Separator />
                  <ScrollArea className="flex-1">
                    <div className="flex flex-col gap-2 px-5 py-5">
                      {sortOptions.map((option) => {
                        const active = sortBy === option.value;

                        return (
                          <Button
                            key={option.value}
                            type="button"
                            variant="outline"
                            onClick={() => {
                              setSortBy(option.value);
                              setMobileSortOpen(false);
                            }}
                            className={cn(
                              'h-auto justify-between rounded-2xl px-4 py-3 text-left',
                              active
                                ? 'border-primary/20 bg-primary/8 text-foreground hover:bg-primary/12'
                                : 'border-border/70 bg-background text-foreground hover:bg-muted/55'
                            )}
                          >
                            <span className="truncate">{option.label}</span>
                            {active ? <Check aria-hidden="true" data-icon="inline-end" /> : null}
                          </Button>
                        );
                      })}
                    </div>
                  </ScrollArea>
                </SheetContent>
              </Sheet>

              <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
                <SheetTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    pill
                    className="border-border/70 bg-background/92 h-10 px-4 text-sm font-semibold"
                  >
                    <SlidersHorizontal aria-hidden="true" data-icon="inline-start" />
                    Filters
                    {totalAppliedFilters > 0 ? (
                      <Badge
                        aria-hidden="true"
                        className="bg-primary text-primary-foreground rounded-full border-0 px-1.5 py-0 text-[0.7rem]"
                      >
                        {totalAppliedFilters}
                      </Badge>
                    ) : null}
                    {totalAppliedFilters > 0 ? (
                      <span className="sr-only">{totalAppliedFilters} filters selected</span>
                    ) : null}
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side="bottom"
                  className="border-border/70 flex h-[min(88dvh,760px)] flex-col gap-0 rounded-t-[28px] px-0 pb-0"
                >
                  <SheetHeader className="px-5 pt-5 pb-4 text-left">
                    <SheetTitle>Filters</SheetTitle>
                    <SheetDescription>
                      Refine category, duration, location, and budget with a touch-friendly filter
                      sheet.
                    </SheetDescription>
                  </SheetHeader>
                  <Separator />
                  <ScrollArea className="flex-1">
                    <div className="flex flex-col gap-6 px-5 py-5">
                      <MobileFilterSection
                        title="Category"
                        description="Choose the experience types you want to browse."
                      >
                        {categoryOptions.map((category) => (
                          <CheckItem
                            key={category.value}
                            label={category.label}
                            count={category.count}
                            checked={selectedCategories.includes(category.value)}
                            onChange={() =>
                              setSelectedCategories((current) =>
                                toggleValue(current, category.value)
                              )
                            }
                          />
                        ))}
                      </MobileFilterSection>

                      <Separator />

                      <MobileFilterSection
                        title="Duration"
                        description="Filter for quick outings, half days, or longer itineraries."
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
                      </MobileFilterSection>

                      <Separator />

                      <MobileFilterSection
                        title="Location"
                        description="Narrow the catalog to the area that fits your route."
                      >
                        {locationOptions.map((location) => (
                          <CheckItem
                            key={location.value}
                            label={location.label}
                            count={location.count}
                            checked={selectedLocations.includes(location.value)}
                            onChange={() =>
                              setSelectedLocations((current) =>
                                toggleValue(current, location.value)
                              )
                            }
                          />
                        ))}
                      </MobileFilterSection>

                      <Separator />

                      <MobileFilterSection
                        title="Price"
                        description="Adjust the maximum price for the tours you want to compare."
                      >
                        <div className="border-border/70 bg-muted/30 rounded-2xl border p-4">
                          <div className="mb-3 flex justify-between">
                            <span className="text-muted-foreground text-sm">Up to</span>
                            <span className="text-foreground text-sm font-extrabold">
                              {formatPrice(maxPrice)}
                            </span>
                          </div>
                          <Slider
                            aria-label="Maximum price"
                            aria-valuetext={`Maximum price ${formatPrice(maxPrice)}`}
                            min={0}
                            max={maxAvailablePrice}
                            step={5}
                            value={[maxPrice]}
                            onValueChange={(value) => setMaxPrice(value[0] ?? maxPrice)}
                            className="[&_[role=slider]]:border-primary [&_[role=slider]]:bg-background [&_[data-slot='slider-range']]:bg-primary [&_[data-slot='slider-track']]:bg-primary/12 [&_[role=slider]]:size-5 [&_[role=slider]]:shadow-sm [&_[role=slider]]:ring-offset-2"
                          />
                          <div className="mt-1.5 flex justify-between">
                            <span className="text-muted-foreground text-xs">{formatPrice(0)}</span>
                            <span className="text-muted-foreground text-xs">
                              {formatPrice(maxAvailablePrice)}
                            </span>
                          </div>
                        </div>
                      </MobileFilterSection>
                    </div>
                  </ScrollArea>
                  <Separator />
                  <div className="flex items-center justify-between gap-3 px-5 py-4">
                    <Button type="button" variant="ghost" pill onClick={onClearAll}>
                      Clear all
                    </Button>
                    <Button type="button" pill onClick={() => setMobileFiltersOpen(false)}>
                      Apply filters
                    </Button>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>

          {visibleQuickChips.length > 0 ? (
            <>
              {isRefreshing ? (
                <Badge
                  variant="secondary"
                  className="w-fit rounded-full px-3 py-1 text-[0.68rem] font-medium"
                >
                  Updating results...
                </Badge>
              ) : null}
              <div className="tours-toolbar__quick-chips hidden flex-wrap items-center gap-2 lg:flex">
                {visibleQuickChips.map((chip) => (
                  <Button
                    key={chip.key}
                    type="button"
                    variant="outline"
                    pill
                    className={quickChipClassName(chip.active)}
                    onClick={chip.onSelect}
                  >
                    {chip.label}
                  </Button>
                ))}
              </div>
              <div className="tours-toolbar__quick-chips lg:hidden">
                <ScrollArea className="w-full whitespace-nowrap">
                  <div className="flex w-max gap-2 pr-4 pb-1">
                    {visibleQuickChips.map((chip) => (
                      <Button
                        key={chip.key}
                        type="button"
                        variant="outline"
                        pill
                        className={quickChipClassName(chip.active)}
                        onClick={chip.onSelect}
                      >
                        {chip.label}
                      </Button>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
