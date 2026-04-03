'use client';

import React, { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronDown, Clock, Heart, MapPin, Play, Search, SearchX, Star, X } from 'lucide-react';
import { useCurrency } from '@/context/CurrencyContext';
import { useI18n } from '@/context/I18nContext';
import { useCart } from '@/context/CartContext';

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
  category: { id: string; name: string; slug: string } | null;
  location: { id: string; name: string; slug: string } | null;
};

export type ToursPageInitialFilters = {
  searchQuery: string;
  selectedCategories: string[];
  selectedLocations: string[];
  selectedDurations: string[];
  maxPrice: number;
  sortBy: string;
};

type Props = {
  initialTours: ListingTour[];
  categories: ListingCategory[];
  locations: ListingLocation[];
  initialFilters: ToursPageInitialFilters;
};

const DEFAULT_MAX_PRICE = 500;
const DURATION_OPTIONS = [
  { value: 'short', label: '0-3 hours' },
  { value: 'medium', label: '3-6 hours' },
  { value: 'long', label: '6+ hours' },
];

const CATEGORY_COLORS: Record<string, { dot: string; text: string }> = {
  'Sunset Cruises': { dot: '#f59e0b', text: '#92400e' },
  'Dinner Shows': { dot: '#8b5cf6', text: '#5b21b6' },
  'Private Yachts': { dot: '#1e3a5f', text: '#1e3a5f' },
  'City Tours': { dot: '#309cc7', text: '#0c4a6e' },
  Activities: { dot: '#10b981', text: '#065f46' },
  'Day Trips': { dot: '#f97316', text: '#9a3412' },
  Cultural: { dot: '#ec4899', text: '#9d174d' },
  Adventure: { dot: '#ef4444', text: '#991b1b' },
};

function getCategoryColor(categoryName: string) {
  const match = Object.entries(CATEGORY_COLORS).find(
    ([key]) => key.toLowerCase() === categoryName.toLowerCase()
  );
  return match?.[1] ?? { dot: '#64748b', text: '#475569' };
}

function getEmbedUrl(url: string) {
  if (url.includes('youtube.com/watch?v=')) return url.replace('watch?v=', 'embed/');
  if (url.includes('youtu.be/')) return url.replace('youtu.be/', 'youtube.com/embed/');
  return url;
}

function toggleValue(values: string[], value: string) {
  return values.includes(value) ? values.filter((entry) => entry !== value) : [...values, value];
}

function buildQueryString(filters: ToursPageInitialFilters) {
  const params = new URLSearchParams();

  if (filters.searchQuery.trim()) params.set('q', filters.searchQuery.trim());
  if (filters.selectedCategories.length > 0)
    params.set('category', filters.selectedCategories.join(','));
  if (filters.selectedLocations.length > 0)
    params.set('location', filters.selectedLocations.join(','));
  if (filters.selectedDurations.length > 0)
    params.set('duration', filters.selectedDurations.join(','));
  if (filters.maxPrice < DEFAULT_MAX_PRICE) params.set('maxPrice', String(filters.maxPrice));
  if (filters.sortBy !== 'recommended') params.set('sort', filters.sortBy);

  return params.toString();
}

export default function ToursPageClient({
  initialTours,
  categories,
  locations,
  initialFilters,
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
    const nextQuery = buildQueryString({
      searchQuery: debouncedQuery,
      selectedCategories,
      selectedLocations,
      selectedDurations,
      maxPrice,
      sortBy,
    });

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
  ]);

  const totalActiveFilters =
    selectedCategories.length +
    selectedLocations.length +
    selectedDurations.length +
    (maxPrice < DEFAULT_MAX_PRICE ? 1 : 0);
  const hasActiveFilters = totalActiveFilters > 0 || searchQuery.trim().length > 0;

  const selectedCategoryNames = useMemo(
    () =>
      selectedCategories
        .map((slug) => categories.find((category) => category.slug === slug)?.name)
        .filter(Boolean) as string[],
    [categories, selectedCategories]
  );

  const selectedLocationNames = useMemo(
    () =>
      selectedLocations
        .map((slug) => locations.find((location) => location.slug === slug)?.name)
        .filter(Boolean) as string[],
    [locations, selectedLocations]
  );

  const clearAll = useCallback(() => {
    setSearchQuery('');
    setDebouncedQuery('');
    setSelectedCategories([]);
    setSelectedLocations([]);
    setSelectedDurations([]);
    setMaxPrice(DEFAULT_MAX_PRICE);
    setSortBy('recommended');
  }, []);

  const filterButtonClass = useCallback(
    (key: string, activeCount: number) =>
      [
        'inline-flex items-center gap-1.5 rounded-full border px-[1.1rem] py-[0.55rem]',
        'cursor-pointer text-[0.88rem] font-bold whitespace-nowrap transition-all',
        activeCount > 0
          ? 'border-navy-mid bg-navy-mid text-white'
          : openDropdown === key
            ? 'border-gray-800 bg-white text-gray-800'
            : 'border-[#d0d0d0] bg-white text-gray-800',
      ].join(' '),
    [openDropdown]
  );

  return (
    <>
      <div className="h-[70px]" />

      <div
        ref={filterBarRef}
        className="sticky top-[70px] z-[200] border-b border-gray-200 bg-white py-2.5"
      >
        <div className="container">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <button
                onClick={() => setOpenDropdown((prev) => (prev === 'category' ? null : 'category'))}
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
                    className={`transition-transform duration-200 ${openDropdown === 'category' ? 'rotate-180' : ''}`}
                  />
                )}
              </button>
              {openDropdown === 'category' && (
                <DropdownPanel
                  onClose={() => setOpenDropdown(null)}
                  onReset={() => setSelectedCategories([])}
                  count={initialTours.length}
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
                onClick={() => setOpenDropdown((prev) => (prev === 'duration' ? null : 'duration'))}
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
                    className={`transition-transform duration-200 ${openDropdown === 'duration' ? 'rotate-180' : ''}`}
                  />
                )}
              </button>
              {openDropdown === 'duration' && (
                <DropdownPanel
                  onClose={() => setOpenDropdown(null)}
                  onReset={() => setSelectedDurations([])}
                  count={initialTours.length}
                >
                  {DURATION_OPTIONS.map((option) => (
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
                onClick={() => setOpenDropdown((prev) => (prev === 'location' ? null : 'location'))}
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
                    className={`transition-transform duration-200 ${openDropdown === 'location' ? 'rotate-180' : ''}`}
                  />
                )}
              </button>
              {openDropdown === 'location' && (
                <DropdownPanel
                  onClose={() => setOpenDropdown(null)}
                  onReset={() => setSelectedLocations([])}
                  count={initialTours.length}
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
                onClick={() => setOpenDropdown((prev) => (prev === 'price' ? null : 'price'))}
                className={filterButtonClass('price', maxPrice < DEFAULT_MAX_PRICE ? 1 : 0)}
              >
                Max Price{maxPrice < DEFAULT_MAX_PRICE ? `: €${maxPrice}` : ''}
                {maxPrice >= DEFAULT_MAX_PRICE && (
                  <ChevronDown
                    size={14}
                    className={`transition-transform duration-200 ${openDropdown === 'price' ? 'rotate-180' : ''}`}
                  />
                )}
              </button>
              {openDropdown === 'price' && (
                <DropdownPanel
                  onClose={() => setOpenDropdown(null)}
                  onReset={() => setMaxPrice(DEFAULT_MAX_PRICE)}
                  count={initialTours.length}
                >
                  <div className="px-2 pt-1 pb-2">
                    <div className="mb-3 flex justify-between">
                      <span className="text-[0.85rem] text-gray-500">Up to</span>
                      <span className="text-navy-mid text-[0.95rem] font-extrabold">
                        €{maxPrice}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={DEFAULT_MAX_PRICE}
                      value={maxPrice}
                      onChange={(event) => setMaxPrice(Number(event.target.value))}
                      className="accent-teal w-full"
                    />
                    <div className="mt-1.5 flex justify-between">
                      <span className="text-[0.75rem] text-gray-300">€0</span>
                      <span className="text-[0.75rem] text-gray-300">€{DEFAULT_MAX_PRICE}</span>
                    </div>
                  </div>
                </DropdownPanel>
              )}
            </div>

            <div className="h-7 w-px shrink-0 bg-gray-200" />

            <div className="relative max-w-[360px] flex-1">
              <Search
                size={15}
                className="absolute top-1/2 left-3 -translate-y-1/2 text-gray-300"
              />
              <input
                type="text"
                placeholder={t('search_placeholder') || 'Search tours...'}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="w-full rounded-full border border-[#e0e0e0] bg-[#fafafa] py-[0.55rem] pr-4 pl-9 text-[0.88rem] outline-none"
              />
            </div>

            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              className="ml-auto cursor-pointer rounded-full border border-[#e0e0e0] bg-[#fafafa] px-4 py-[0.55rem] text-[0.85rem] font-semibold outline-none"
            >
              <option value="recommended">{t('recommended') || 'Recommended'}</option>
              <option value="price-low">{t('price_low') || 'Price: Low to High'}</option>
              <option value="price-high">{t('price_high') || 'Price: High to Low'}</option>
              <option value="rating">{t('rating') || 'Top Rated'}</option>
              <option value="newest">Newest</option>
            </select>

            {hasActiveFilters && (
              <button
                onClick={clearAll}
                className="flex items-center gap-1 rounded-full border border-[#e0e0e0] bg-white px-4 py-[0.55rem] text-[0.83rem] font-semibold whitespace-nowrap text-gray-400 transition-colors hover:border-gray-400 hover:text-gray-600"
              >
                <X size={13} /> Clear all
              </button>
            )}
          </div>
        </div>
      </div>

      <section className="container pt-8 pb-16">
        <p className="mb-6 text-[0.9rem] font-semibold text-gray-400">
          <span>{initialTours.length}</span> {t('tours_found') || 'tours found'}
        </p>

        {initialTours.length === 0 ? (
          <div className="rounded-3xl border border-slate-100 bg-white p-16 text-center shadow-[0_4px_24px_rgba(0,0,0,0.04)]">
            <div className="from-teal-pale to-teal-wash mx-auto mb-6 flex h-[88px] w-[88px] items-center justify-center rounded-full bg-gradient-to-br">
              <SearchX size={40} className="text-teal" />
            </div>
            <h3 className="text-navy-mid mb-2 text-[1.5rem] font-bold">
              No tours match your filters
            </h3>
            <p className="mx-auto mb-7 max-w-[380px] text-[0.95rem] leading-relaxed text-gray-500">
              Try broadening your search and explore what is available right now.
            </p>
            {hasActiveFilters && (
              <div className="mb-7 flex flex-wrap justify-center gap-2">
                {selectedCategoryNames.map((name) => (
                  <FilterPill
                    key={name}
                    label={name}
                    onRemove={() =>
                      setSelectedCategories((current) =>
                        current.filter(
                          (slug) =>
                            categories.find((category) => category.slug === slug)?.name !== name
                        )
                      )
                    }
                  />
                ))}
                {selectedLocationNames.map((name) => (
                  <FilterPill
                    key={name}
                    label={name}
                    onRemove={() =>
                      setSelectedLocations((current) =>
                        current.filter(
                          (slug) =>
                            locations.find((location) => location.slug === slug)?.name !== name
                        )
                      )
                    }
                  />
                ))}
                {selectedDurations.map((value) => (
                  <FilterPill
                    key={value}
                    label={
                      DURATION_OPTIONS.find((option) => option.value === value)?.label ?? value
                    }
                    onRemove={() =>
                      setSelectedDurations((current) => current.filter((d) => d !== value))
                    }
                  />
                ))}
                {maxPrice < DEFAULT_MAX_PRICE && (
                  <FilterPill
                    label={`Max €${maxPrice}`}
                    onRemove={() => setMaxPrice(DEFAULT_MAX_PRICE)}
                  />
                )}
              </div>
            )}
            <button
              onClick={clearAll}
              className="bg-teal hover:bg-teal/90 rounded-full px-5 py-2.5 text-[0.95rem] font-semibold text-white transition-colors"
            >
              Clear all filters
            </button>
          </div>
        ) : (
          <>
            <div className="from-navy-mid to-teal mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r px-6 py-5">
              <div>
                <p className="mb-1 text-[0.72rem] font-bold tracking-[0.08em] text-white/80 uppercase">
                  SeaLand Club Exclusive
                </p>
                <p className="mb-0.5 text-[1.05rem] font-extrabold text-white">
                  Build your own Istanbul package
                </p>
                <p className="text-[0.82rem] text-white/75">
                  Mix and match tours and save more across your itinerary.
                </p>
              </div>
              <Link
                href="/packages"
                className="text-navy-mid shrink-0 rounded-[25px] bg-white px-[1.4rem] py-[0.65rem] text-[0.88rem] font-extrabold no-underline shadow-[0_4px_12px_rgba(0,0,0,0.15)]"
              >
                Build Package →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 xl:grid-cols-3">
              {initialTours.map((tour) => (
                <TourCard
                  key={tour.id}
                  tour={tour}
                  formatPrice={formatPrice}
                  t={t}
                  setActiveVideo={setActiveVideo}
                />
              ))}
            </div>
          </>
        )}
      </section>

      {activeVideo && (
        <div
          className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/90"
          onClick={() => setActiveVideo(null)}
        >
          <button
            onClick={() => setActiveVideo(null)}
            className="absolute top-5 right-5 z-[100001] flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-0 bg-white/20 text-white"
          >
            <X size={20} />
          </button>
          <div
            className="aspect-video w-[90%] max-w-[1000px] overflow-hidden rounded-xl bg-black"
            onClick={(event) => event.stopPropagation()}
          >
            <iframe
              src={getEmbedUrl(activeVideo)}
              title="Tour Video"
              className="h-full w-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </>
  );
}

function TourCard({
  tour,
  formatPrice,
  t,
  setActiveVideo,
}: {
  tour: ListingTour;
  formatPrice: (price: number) => string;
  t: (key: string) => string;
  setActiveVideo: (url: string) => void;
}) {
  const { toggleWishlist, isInWishlist } = useCart();
  const [carouselIndex, setCarouselIndex] = useState(0);
  const wishlisted = isInWishlist(tour.id);

  const images = useMemo(
    () =>
      [
        ...new Set([tour.mainImage, ...tour.gallery, ...tour.sideImages].filter(Boolean)),
      ] as string[],
    [tour.gallery, tour.mainImage, tour.sideImages]
  );

  const hasDiscount = (tour.adultDiscount ?? 0) > 0 || (tour.basePriceDiscount ?? 0) > 0;
  const rawPrice = tour.adultPrice ?? tour.price;
  const discountPercent = tour.adultDiscount ?? tour.basePriceDiscount ?? 0;
  const displayPrice = hasDiscount ? rawPrice * (1 - discountPercent / 100) : rawPrice;
  const likelyToSellOut = tour.reviewCount >= 500 && tour.rating >= 4.7;
  const durationLabel =
    tour.durationHours !== null && tour.durationHours !== undefined
      ? tour.durationHours < 1
        ? `${Math.round(tour.durationHours * 60)} minutes`
        : `${tour.durationHours} hour${tour.durationHours > 1 ? 's' : ''}`
      : tour.durationText;

  return (
    <Link
      href={`/tours/${tour.slug || tour.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-inherit no-underline shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div
        className="relative h-[220px] shrink-0 overflow-hidden"
        onMouseLeave={() => setCarouselIndex(0)}
      >
        {images.map((src, index) => (
          <Image
            key={src + index}
            src={src}
            alt={`${tour.title} ${index + 1}`}
            fill
            sizes="(max-width:768px) 100vw, (max-width:1200px) 50vw, 25vw"
            style={{
              objectFit: 'cover',
              opacity: carouselIndex === index ? 1 : 0,
              transition: 'opacity 0.3s ease',
            }}
            loading="lazy"
          />
        ))}
        {images.length > 1 && (
          <div className="absolute inset-0 z-[5] flex" onClick={(event) => event.preventDefault()}>
            {images.map((_, index) => (
              <div
                key={index}
                className="h-full flex-1"
                onMouseEnter={() => setCarouselIndex(index)}
              />
            ))}
          </div>
        )}
        {images.length > 1 && (
          <div className="absolute bottom-2 left-1/2 z-[6] flex -translate-x-1/2 gap-1">
            {images.map((_, index) => (
              <div
                key={index}
                className="h-[5px] rounded-[3px] bg-white transition-all duration-200"
                style={{
                  width: carouselIndex === index ? 14 : 5,
                  opacity: carouselIndex === index ? 1 : 0.6,
                }}
              />
            ))}
          </div>
        )}

        {tour.badge && (
          <div className="absolute top-2.5 left-2.5 z-[7] rounded-full bg-white/95 px-3 py-1 text-[10px] font-extrabold tracking-[0.05em] text-slate-700 uppercase shadow">
            {t(tour.badge.toLowerCase().replace(/ /g, '_'))}
          </div>
        )}

        {likelyToSellOut && !tour.badge && (
          <div className="absolute top-2.5 left-2.5 z-[7] rounded-[20px] bg-gradient-to-br from-amber-400 to-red-500 px-[9px] py-[3px] text-[0.62rem] font-extrabold tracking-[0.05em] text-white uppercase">
            Likely to Sell Out
          </div>
        )}

        {tour.videoUrl && (
          <button
            className="text-teal absolute top-3 right-[58px] z-10 flex size-[30px] items-center justify-center rounded-full border-0 bg-white/90 shadow-[0_2px_8px_rgba(0,0,0,0.15)]"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setActiveVideo(tour.videoUrl!);
            }}
          >
            <Play size={13} fill="currentColor" style={{ marginLeft: 2 }} />
          </button>
        )}

        <button
          className={`absolute top-3 right-3 z-10 flex size-9 items-center justify-center rounded-full border border-white/40 bg-white/90 text-slate-600 shadow transition-colors ${wishlisted ? 'text-rose-500' : 'hover:text-rose-500'}`}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void toggleWishlist(tour.id);
          }}
        >
          <Heart size={18} />
        </button>
      </div>

      <div className="flex flex-col px-1 pt-3 pb-1">
        {tour.category?.name && (
          <div className="mb-1 flex items-center gap-1.5">
            <span
              className="inline-block h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ background: getCategoryColor(tour.category.name).dot }}
            />
            <span
              className="text-[0.68rem] font-bold tracking-[0.07em] uppercase"
              style={{ color: getCategoryColor(tour.category.name).text }}
            >
              {tour.category.name}
            </span>
          </div>
        )}

        <h3 className="text-navy-mid mb-1.5 line-clamp-2 text-base leading-tight font-bold tracking-[-0.2px]">
          {tour.title}
        </h3>

        <p className="mb-2 flex flex-wrap items-center gap-1.5 text-[0.82rem] text-gray-500">
          {durationLabel && (
            <span className="flex items-center gap-[3px]">
              <Clock size={13} />
              {durationLabel}
            </span>
          )}
          {durationLabel && tour.location?.name && <span className="text-gray-300">•</span>}
          {tour.location?.name && (
            <span className="flex items-center gap-[3px]">
              <MapPin size={13} />
              {tour.location.name}
            </span>
          )}
        </p>

        <div className="mt-1 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <Star size={14} className="fill-sunset text-sunset shrink-0" />
            <span className="text-navy-mid text-[0.88rem] font-bold">{tour.rating}</span>
            {tour.reviewCount > 0 && (
              <span className="text-[0.78rem] text-gray-400">
                ({tour.reviewCount.toLocaleString()})
              </span>
            )}
          </div>

          <div className="text-right">
            {hasDiscount && (
              <div className="mb-px text-[0.75rem] text-gray-300 line-through">
                {formatPrice(rawPrice)}
              </div>
            )}
            <div className="mb-0.5 text-[0.62rem] leading-none font-bold tracking-[0.08em] text-gray-400 uppercase">
              {t('from') || 'From'}
            </div>
            <div
              className={`text-[1.15rem] leading-none font-extrabold ${hasDiscount ? 'text-red-500' : 'text-sunset'}`}
            >
              {formatPrice(displayPrice)}
            </div>
            {hasDiscount && (
              <div className="text-success mt-0.5 text-[0.65rem] font-bold">
                Save {discountPercent}%
              </div>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

function DropdownPanel({
  children,
  onClose,
  onReset,
  count,
}: {
  children: React.ReactNode;
  onClose: () => void;
  onReset: () => void;
  count: number;
}) {
  return (
    <div className="absolute top-[calc(100%+8px)] left-0 z-[500] flex min-w-[260px] flex-col rounded-2xl border border-gray-100 bg-white shadow-[0_8px_40px_rgba(0,0,0,0.14)]">
      <div className="border-b border-[#f0f0f0] px-5 pt-4 pb-2">{children}</div>
      <div className="flex items-center justify-between px-5 py-3">
        <button
          onClick={onReset}
          className="cursor-pointer border-0 bg-transparent text-[0.83rem] font-bold text-gray-600 underline"
        >
          Reset
        </button>
        <button
          onClick={onClose}
          className="bg-teal hover:bg-teal/90 cursor-pointer rounded-full border-0 px-[1.2rem] py-2 text-[0.85rem] font-bold text-white transition-colors"
        >
          Show {count} results
        </button>
      </div>
    </div>
  );
}

function CheckItem({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-lg px-1 py-[0.55rem]">
      <div
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border-2 transition-all duration-150 ${
          checked ? 'border-teal bg-teal' : 'border-gray-300 bg-white'
        }`}
      >
        {checked && (
          <svg width="11" height="9" viewBox="0 0 11 9" fill="none">
            <path
              d="M1 4L4 7.5L10 1"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
      <input type="checkbox" checked={checked} onChange={onChange} className="hidden" />
      <span className={`text-[0.92rem] text-gray-800 ${checked ? 'font-bold' : 'font-medium'}`}>
        {label}
      </span>
    </label>
  );
}

function FilterPill({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-[10px] py-1 text-[0.8rem] font-semibold text-slate-600">
      {label}
      <button
        onClick={onRemove}
        className="flex cursor-pointer items-center border-0 bg-transparent p-0 text-gray-400 hover:text-gray-600"
      >
        <X size={12} />
      </button>
    </span>
  );
}
