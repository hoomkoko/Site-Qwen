'use client';

import { useId, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { Check, ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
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

type DurationOption = {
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
  onClearAll: () => void;
};

type DesktopFilterKey = 'category' | 'duration' | 'location' | 'price';

type FacetOption = {
  value: string;
  label: string;
};

type FilterPanelProps = {
  title: string;
  description: string;
  onReset: () => void;
  onApply: () => void;
  children: ReactNode;
};

function FilterPanel({ title, description, onReset, onApply, children }: FilterPanelProps) {
  return (
    <div className="flex flex-col">
      <div className="px-4 pt-4 pb-3">
        <h3 className="text-foreground text-sm font-semibold">{title}</h3>
        <p className="text-muted-foreground mt-1 text-xs leading-5">{description}</p>
      </div>
      <Separator />
      <ScrollArea className="max-h-72">
        <div className="flex flex-col gap-3 p-3">{children}</div>
      </ScrollArea>
      <Separator />
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <Button
          type="button"
          onClick={onReset}
          variant="ghost"
          size="sm"
          pill
          className="text-muted-foreground hover:text-foreground px-0 text-sm font-semibold hover:bg-transparent"
        >
          Reset
        </Button>
        <Button type="button" onClick={onApply} size="sm" pill className="px-4">
          Apply filters
        </Button>
      </div>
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
  onApply: () => void;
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
  onApply,
  emptyText,
  searchPlaceholder,
}: FacetCommandPanelProps) {
  return (
    <div className="flex flex-col">
      <div className="px-4 pt-4 pb-3">
        <h3 className="text-foreground text-sm font-semibold">{title}</h3>
        <p className="text-muted-foreground mt-1 text-xs leading-5">{description}</p>
      </div>
      <Separator />
      <Command className="bg-transparent">
        {searchPlaceholder ? <CommandInput placeholder={searchPlaceholder} /> : null}
        <CommandList className="max-h-72 px-2 py-2">
          <CommandEmpty className="text-muted-foreground py-8 text-sm">{emptyText}</CommandEmpty>
          <CommandGroup className="p-0">
            {options.map((option) => {
              const selected = selectedValues.includes(option.value);

              return (
                <CommandItem
                  key={option.value}
                  value={`${option.label} ${option.value}`}
                  onSelect={() => onToggle(option.value)}
                  className="min-h-11 cursor-pointer rounded-2xl px-3 py-2.5"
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
                </CommandItem>
              );
            })}
          </CommandGroup>
        </CommandList>
      </Command>
      <Separator />
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <Button
          type="button"
          onClick={onReset}
          variant="ghost"
          size="sm"
          pill
          className="text-muted-foreground hover:text-foreground px-0 text-sm font-semibold hover:bg-transparent"
        >
          Reset
        </Button>
        <Button type="button" onClick={onApply} size="sm" pill className="px-4">
          Apply filters
        </Button>
      </div>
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
  onClearAll,
}: FilterToolbarProps) {
  const [openDesktopFilter, setOpenDesktopFilter] = useState<DesktopFilterKey | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const searchFieldId = useId();
  const categoryOptions = categories.map((category) => ({
    value: category.slug,
    label: category.name,
  }));
  const locationOptions = locations.map((location) => ({
    value: location.slug,
    label: location.name,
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
      'h-11 justify-between rounded-full border px-4 text-sm font-semibold shadow-none',
      activeCount > 0
        ? 'border-primary/15 bg-primary text-primary-foreground hover:bg-primary/92'
        : openDesktopFilter === key
          ? 'border-foreground/15 bg-background text-foreground'
          : 'border-border/70 bg-background/80 text-foreground hover:bg-muted/70'
    );

  const renderFilterCounter = (count: number, key: DesktopFilterKey) =>
    count > 0 ? (
      <Badge
        variant="secondary"
        className="min-w-5 rounded-full border-0 bg-white/18 px-1.5 py-0 text-[0.7rem] font-bold text-current"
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

  return (
    <div className="border-border/60 bg-background/88 sticky top-[var(--site-header-offset)] z-[200] border-b py-3 backdrop-blur-xl">
      <div className="sl-container sl-container--catalog">
        <div className="flex flex-col gap-3">
          <div className="hidden items-center justify-between gap-4 lg:flex">
            <div className="text-muted-foreground inline-flex items-center gap-2 text-xs font-semibold tracking-[0.16em] uppercase">
              <SlidersHorizontal aria-hidden="true" className="size-3.5" />
              Refine the catalog
            </div>
            {hasActiveFilters ? (
              <Badge
                variant="secondary"
                className="border-border/70 bg-background/88 rounded-full border px-3 py-1 text-[0.68rem] font-semibold tracking-[0.16em] uppercase"
              >
                <span className="tabular-nums">{totalAppliedFilters}</span> filter
                {totalAppliedFilters === 1 ? '' : 's'} active
              </Badge>
            ) : (
              <p className="text-muted-foreground text-sm">
                Search and narrow the catalog without leaving the page.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
            <div className="hidden flex-wrap items-center gap-2.5 lg:flex">
              <Popover
                open={openDesktopFilter === 'category'}
                onOpenChange={(open) => setOpenDesktopFilter(open ? 'category' : null)}
              >
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    aria-expanded={openDesktopFilter === 'category'}
                    variant="outline"
                    pill
                    className={filterButtonClass('category', selectedCategories.length)}
                  >
                    <span>Category</span>
                    {renderFilterCounter(selectedCategories.length, 'category')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  sideOffset={10}
                  className="border-border/70 bg-popover/95 shadow-dropdown w-[320px] rounded-[28px] p-0 backdrop-blur-xl"
                >
                  <FacetCommandPanel
                    title="Category"
                    description="Choose the experience types you want to browse."
                    options={categoryOptions}
                    selectedValues={selectedCategories}
                    onToggle={(value) =>
                      setSelectedCategories((current) => toggleValue(current, value))
                    }
                    onReset={() => setSelectedCategories([])}
                    onApply={() => setOpenDesktopFilter(null)}
                    searchPlaceholder="Search categories"
                    emptyText="No categories match your search."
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
                    variant="outline"
                    pill
                    className={filterButtonClass('duration', selectedDurations.length)}
                  >
                    <span>Duration</span>
                    {renderFilterCounter(selectedDurations.length, 'duration')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  sideOffset={10}
                  className="border-border/70 bg-popover/95 shadow-dropdown w-[320px] rounded-[28px] p-0 backdrop-blur-xl"
                >
                  <FacetCommandPanel
                    title="Duration"
                    description="Filter for quick outings, half days, or longer itineraries."
                    options={durationFacetOptions}
                    selectedValues={selectedDurations}
                    onToggle={(value) =>
                      setSelectedDurations((current) => toggleValue(current, value))
                    }
                    onReset={() => setSelectedDurations([])}
                    onApply={() => setOpenDesktopFilter(null)}
                    emptyText="No duration filters are available."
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
                    variant="outline"
                    pill
                    className={filterButtonClass('location', selectedLocations.length)}
                  >
                    <span>Location</span>
                    {renderFilterCounter(selectedLocations.length, 'location')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  sideOffset={10}
                  className="border-border/70 bg-popover/95 shadow-dropdown w-[320px] rounded-[28px] p-0 backdrop-blur-xl"
                >
                  <FacetCommandPanel
                    title="Location"
                    description="Narrow the catalog to the area that fits your route."
                    options={locationOptions}
                    selectedValues={selectedLocations}
                    onToggle={(value) =>
                      setSelectedLocations((current) => toggleValue(current, value))
                    }
                    onReset={() => setSelectedLocations([])}
                    onApply={() => setOpenDesktopFilter(null)}
                    searchPlaceholder="Search locations"
                    emptyText="No locations match your search."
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
                    variant="outline"
                    pill
                    className={filterButtonClass('price', priceFilterActive ? 1 : 0)}
                  >
                    <span>Max {priceFilterActive ? formatPrice(maxPrice) : 'Price'}</span>
                    {renderFilterCounter(priceFilterActive ? 1 : 0, 'price')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  sideOffset={10}
                  className="border-border/70 bg-popover/95 shadow-dropdown w-[320px] rounded-[28px] p-0 backdrop-blur-xl"
                >
                  <FilterPanel
                    title="Price"
                    description="Adjust the maximum price for the tours you want to compare."
                    onReset={() => setMaxPrice(maxAvailablePrice)}
                    onApply={() => setOpenDesktopFilter(null)}
                  >
                    <div className="px-1">
                      <div className="mb-3 flex justify-between">
                        <span className="text-muted-foreground text-sm">Up to</span>
                        <span className="text-foreground text-sm font-extrabold">
                          {formatPrice(maxPrice)}
                        </span>
                      </div>
                      <Slider
                        aria-label="Maximum price"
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

            <Separator orientation="vertical" className="hidden h-8 lg:block" />

            <div
              role="search"
              aria-label="Tour search and quick actions"
              className="flex flex-col gap-2.5 sm:flex-row sm:items-end lg:min-w-[min(26rem,100%)] lg:flex-1 lg:justify-end"
            >
              <div className="flex min-w-[220px] flex-1 flex-col gap-1.5 lg:min-w-[320px]">
                <Label
                  htmlFor={searchFieldId}
                  className="text-muted-foreground sr-only text-[0.68rem] font-semibold tracking-[0.18em] uppercase lg:not-sr-only"
                >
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
                    className="border-border/70 bg-background/80 h-11 rounded-full pr-4 pl-10 text-sm shadow-none"
                  />
                </div>
              </div>

              {hasActiveFilters ? (
                <Button
                  type="button"
                  onClick={onClearAll}
                  variant="ghost"
                  pill
                  className="text-muted-foreground hover:bg-muted/80 hover:text-foreground h-11 shrink-0 border border-transparent px-4 text-sm font-semibold whitespace-nowrap"
                >
                  <X aria-hidden="true" data-icon="inline-start" />
                  Clear all
                </Button>
              ) : null}

              <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
                <SheetTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    pill
                    className="border-border/70 bg-background/80 h-11 px-4 text-sm font-semibold lg:hidden"
                  >
                    <SlidersHorizontal aria-hidden="true" data-icon="inline-start" />
                    Filters
                    {totalAppliedFilters > 0 ? (
                      <Badge className="bg-primary text-primary-foreground rounded-full border-0 px-1.5 py-0 text-[0.7rem]">
                        {totalAppliedFilters}
                      </Badge>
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
                        {categories.map((category) => (
                          <CheckItem
                            key={category.id}
                            label={category.name}
                            checked={selectedCategories.includes(category.slug)}
                            onChange={() =>
                              setSelectedCategories((current) =>
                                toggleValue(current, category.slug)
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
                        {locations.map((location) => (
                          <CheckItem
                            key={location.id}
                            label={location.name}
                            checked={selectedLocations.includes(location.slug)}
                            onChange={() =>
                              setSelectedLocations((current) => toggleValue(current, location.slug))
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
        </div>
      </div>
    </div>
  );
}
