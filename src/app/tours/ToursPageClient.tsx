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

  const filterButtonStyle = useCallback(
    (key: string, activeCount: number): React.CSSProperties => ({
      display: 'flex',
      alignItems: 'center',
      gap: '0.4rem',
      padding: '0.55rem 1.1rem',
      borderRadius: 50,
      cursor: 'pointer',
      fontWeight: 700,
      fontSize: '0.88rem',
      whiteSpace: 'nowrap',
      transition: 'all 0.18s ease',
      border:
        activeCount > 0
          ? '1.5px solid var(--secondary)'
          : openDropdown === key
            ? '1.5px solid #333'
            : '1.5px solid #d0d0d0',
      background: activeCount > 0 ? 'var(--secondary)' : 'white',
      color: activeCount > 0 ? 'white' : '#333',
      position: 'relative',
    }),
    [openDropdown]
  );

  return (
    <>
      <div style={{ height: 70 }} />

      <div
        ref={filterBarRef}
        style={{
          background: 'white',
          borderBottom: '1px solid #eee',
          padding: '0.6rem 0',
          position: 'sticky',
          top: 70,
          zIndex: 200,
        }}
      >
        <div className="container">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setOpenDropdown((prev) => (prev === 'category' ? null : 'category'))}
                style={filterButtonStyle('category', selectedCategories.length)}
              >
                Category
                {selectedCategories.length > 0 ? (
                  <span style={badgeStyle}>{selectedCategories.length}</span>
                ) : (
                  <ChevronDown size={14} style={chevronStyle(openDropdown === 'category')} />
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

            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setOpenDropdown((prev) => (prev === 'duration' ? null : 'duration'))}
                style={filterButtonStyle('duration', selectedDurations.length)}
              >
                Duration
                {selectedDurations.length > 0 ? (
                  <span style={badgeStyle}>{selectedDurations.length}</span>
                ) : (
                  <ChevronDown size={14} style={chevronStyle(openDropdown === 'duration')} />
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

            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setOpenDropdown((prev) => (prev === 'location' ? null : 'location'))}
                style={filterButtonStyle('location', selectedLocations.length)}
              >
                Location
                {selectedLocations.length > 0 ? (
                  <span style={badgeStyle}>{selectedLocations.length}</span>
                ) : (
                  <ChevronDown size={14} style={chevronStyle(openDropdown === 'location')} />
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

            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setOpenDropdown((prev) => (prev === 'price' ? null : 'price'))}
                style={filterButtonStyle('price', maxPrice < DEFAULT_MAX_PRICE ? 1 : 0)}
              >
                Max Price{maxPrice < DEFAULT_MAX_PRICE ? `: €${maxPrice}` : ''}
                {maxPrice >= DEFAULT_MAX_PRICE && (
                  <ChevronDown size={14} style={chevronStyle(openDropdown === 'price')} />
                )}
              </button>
              {openDropdown === 'price' && (
                <DropdownPanel
                  onClose={() => setOpenDropdown(null)}
                  onReset={() => setMaxPrice(DEFAULT_MAX_PRICE)}
                  count={initialTours.length}
                >
                  <div style={{ padding: '0.25rem 0.5rem 0.5rem' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginBottom: '0.75rem',
                      }}
                    >
                      <span style={{ fontSize: '0.85rem', color: '#666' }}>Up to</span>
                      <span
                        style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--secondary)' }}
                      >
                        €{maxPrice}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={DEFAULT_MAX_PRICE}
                      value={maxPrice}
                      onChange={(event) => setMaxPrice(Number(event.target.value))}
                      style={{ width: '100%', accentColor: 'var(--primary)' }}
                    />
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginTop: '0.4rem',
                      }}
                    >
                      <span style={{ fontSize: '0.75rem', color: '#aaa' }}>€0</span>
                      <span style={{ fontSize: '0.75rem', color: '#aaa' }}>
                        €{DEFAULT_MAX_PRICE}
                      </span>
                    </div>
                  </div>
                </DropdownPanel>
              )}
            </div>

            <div style={{ width: 1, height: 28, background: '#e0e0e0', flexShrink: 0 }} />

            <div style={{ position: 'relative', flex: 1, maxWidth: 360 }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: 13,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#aaa',
                }}
              />
              <input
                type="text"
                placeholder={t('search_placeholder') || 'Search tours...'}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                style={{
                  width: '100%',
                  padding: '0.55rem 1rem 0.55rem 2.3rem',
                  borderRadius: 50,
                  border: '1.5px solid #e0e0e0',
                  outline: 'none',
                  fontSize: '0.88rem',
                  background: '#fafafa',
                }}
              />
            </div>

            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              style={{
                padding: '0.55rem 1rem',
                borderRadius: 50,
                border: '1.5px solid #e0e0e0',
                fontWeight: 600,
                fontSize: '0.85rem',
                background: '#fafafa',
                cursor: 'pointer',
                outline: 'none',
                marginLeft: 'auto',
              }}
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
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '0.55rem 1rem',
                  borderRadius: 50,
                  border: '1.5px solid #e0e0e0',
                  background: 'white',
                  cursor: 'pointer',
                  fontSize: '0.83rem',
                  fontWeight: 600,
                  color: '#888',
                  whiteSpace: 'nowrap',
                }}
              >
                <X size={13} /> Clear all
              </button>
            )}
          </div>
        </div>
      </div>

      <section className="container" style={{ padding: '2rem 0 4rem' }}>
        <p style={{ fontWeight: 600, marginBottom: '1.5rem', color: '#666', fontSize: '0.9rem' }}>
          <span>{initialTours.length}</span> {t('tours_found') || 'tours found'}
        </p>

        {initialTours.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '4rem 2rem',
              background: 'white',
              borderRadius: 24,
              border: '1px solid #f1f5f9',
              boxShadow: '0 4px 24px rgba(0,0,0,0.04)',
            }}
          >
            <div
              style={{
                width: 88,
                height: 88,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #e0f2fe, #f0f9ff)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1.5rem',
              }}
            >
              <SearchX size={40} style={{ color: 'var(--primary)' }} />
            </div>
            <h3
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '1.5rem',
                color: 'var(--secondary)',
                marginBottom: '0.5rem',
                fontWeight: 700,
              }}
            >
              No tours match your filters
            </h3>
            <p
              style={{
                color: '#64748b',
                fontSize: '0.95rem',
                maxWidth: 380,
                margin: '0 auto 1.75rem',
                lineHeight: 1.6,
              }}
            >
              Try broadening your search and explore what is available right now.
            </p>
            {hasActiveFilters && (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  justifyContent: 'center',
                  marginBottom: '1.75rem',
                }}
              >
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
                {selectedDurations.map((duration) => (
                  <FilterPill
                    key={duration}
                    label={
                      DURATION_OPTIONS.find((option) => option.value === duration)?.label ??
                      duration
                    }
                    onRemove={() =>
                      setSelectedDurations((current) =>
                        current.filter((entry) => entry !== duration)
                      )
                    }
                  />
                ))}
              </div>
            )}
            <button
              onClick={clearAll}
              className="bg-primary hover:bg-primary/90 rounded-full px-5 py-2.5 text-[0.95rem] font-semibold text-white transition-colors"
            >
              Clear all filters
            </button>
          </div>
        ) : (
          <>
            <div
              style={{
                background: 'linear-gradient(135deg, var(--secondary) 0%, var(--primary) 100%)',
                borderRadius: 16,
                padding: '1.25rem 1.5rem',
                marginBottom: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <p
                  style={{
                    color: 'rgba(255,255,255,0.8)',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    marginBottom: 4,
                  }}
                >
                  SeaLand Club Exclusive
                </p>
                <p
                  style={{ color: 'white', fontWeight: 800, fontSize: '1.05rem', marginBottom: 2 }}
                >
                  Build your own Istanbul package
                </p>
                <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.82rem' }}>
                  Mix and match tours and save more across your itinerary.
                </p>
              </div>
              <Link
                href="/packages"
                style={{
                  background: 'white',
                  color: 'var(--secondary)',
                  padding: '0.65rem 1.4rem',
                  borderRadius: 25,
                  fontWeight: 800,
                  fontSize: '0.88rem',
                  textDecoration: 'none',
                  flexShrink: 0,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                }}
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
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.9)',
            zIndex: 100000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          onClick={() => setActiveVideo(null)}
        >
          <button onClick={() => setActiveVideo(null)} style={videoCloseButtonStyle}>
            <X size={20} />
          </button>
          <div
            style={{
              width: '90%',
              maxWidth: '1000px',
              aspectRatio: '16/9',
              background: '#000',
              borderRadius: 12,
              overflow: 'hidden',
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <iframe
              src={getEmbedUrl(activeVideo)}
              title="Tour Video"
              style={{ width: '100%', height: '100%', border: 'none' }}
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
          <div
            style={{ position: 'absolute', inset: 0, display: 'flex', zIndex: 5 }}
            onClick={(event) => event.preventDefault()}
          >
            {images.map((_, index) => (
              <div
                key={index}
                style={{ flex: 1, height: '100%' }}
                onMouseEnter={() => setCarouselIndex(index)}
              />
            ))}
          </div>
        )}
        {images.length > 1 && (
          <div
            style={{
              position: 'absolute',
              bottom: 8,
              left: '50%',
              transform: 'translateX(-50%)',
              display: 'flex',
              gap: 4,
              zIndex: 6,
            }}
          >
            {images.map((_, index) => (
              <div
                key={index}
                style={{
                  width: carouselIndex === index ? 14 : 5,
                  height: 5,
                  borderRadius: 3,
                  background: 'white',
                  opacity: carouselIndex === index ? 1 : 0.6,
                  transition: 'all 0.2s ease',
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
          <div
            style={{
              position: 'absolute',
              top: 10,
              left: 10,
              background: 'linear-gradient(135deg, #f59e0b, #ef4444)',
              color: 'white',
              fontSize: '0.62rem',
              fontWeight: 800,
              padding: '3px 9px',
              borderRadius: 20,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              zIndex: 7,
            }}
          >
            Likely to Sell Out
          </div>
        )}

        {tour.videoUrl && (
          <button
            className="text-primary absolute top-3 right-[58px] z-10 flex size-[30px] items-center justify-center rounded-full border-0 bg-white/90 shadow-[0_2px_8px_rgba(0,0,0,0.15)]"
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

      <div style={{ padding: '0.75rem 0.25rem 0.25rem', display: 'flex', flexDirection: 'column' }}>
        {tour.category?.name && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: '0.3rem' }}>
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: getCategoryColor(tour.category.name).dot,
                flexShrink: 0,
                display: 'inline-block',
              }}
            />
            <span
              style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                color: getCategoryColor(tour.category.name).text,
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
              }}
            >
              {tour.category.name}
            </span>
          </div>
        )}

        <h3
          style={{
            fontSize: '1rem',
            fontWeight: 700,
            color: 'var(--secondary)',
            lineHeight: 1.25,
            letterSpacing: '-0.2px',
            marginBottom: '0.4rem',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {tour.title}
        </h3>

        <p
          style={{
            fontSize: '0.82rem',
            color: '#666',
            marginBottom: '0.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            flexWrap: 'wrap',
          }}
        >
          {durationLabel && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              <Clock size={13} />
              {durationLabel}
            </span>
          )}
          {durationLabel && tour.location?.name && <span style={{ color: '#ccc' }}>•</span>}
          {tour.location?.name && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              <MapPin size={13} />
              {tour.location.name}
            </span>
          )}
        </p>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: '0.25rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <Star
              size={14}
              style={{ fill: 'var(--accent-warm)', color: 'var(--accent-warm)', flexShrink: 0 }}
            />
            <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--secondary)' }}>
              {tour.rating}
            </span>
            {tour.reviewCount > 0 && (
              <span style={{ fontSize: '0.78rem', color: '#888' }}>
                ({tour.reviewCount.toLocaleString()})
              </span>
            )}
          </div>

          <div style={{ textAlign: 'right' }}>
            {hasDiscount && (
              <div
                style={{
                  textDecoration: 'line-through',
                  color: '#aaa',
                  fontSize: '0.75rem',
                  marginBottom: 1,
                }}
              >
                {formatPrice(rawPrice)}
              </div>
            )}
            <div
              style={{
                fontSize: '0.62rem',
                fontWeight: 700,
                color: '#94a3b8',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                lineHeight: 1,
                marginBottom: 2,
              }}
            >
              {t('from') || 'From'}
            </div>
            <div
              style={{
                fontSize: '1.15rem',
                fontWeight: 800,
                color: hasDiscount ? '#e53e3e' : 'var(--accent-warm)',
                lineHeight: 1,
              }}
            >
              {formatPrice(displayPrice)}
            </div>
            {hasDiscount && (
              <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#16a34a', marginTop: 2 }}>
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
    <div
      style={{
        position: 'absolute',
        top: 'calc(100% + 8px)',
        left: 0,
        background: 'white',
        borderRadius: 16,
        minWidth: 260,
        boxShadow: '0 8px 40px rgba(0,0,0,0.14)',
        border: '1px solid #eee',
        zIndex: 500,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ padding: '1rem 1.25rem 0.5rem', borderBottom: '1px solid #f0f0f0' }}>
        {children}
      </div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.75rem 1.25rem',
        }}
      >
        <button
          onClick={onReset}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontSize: '0.83rem',
            fontWeight: 700,
            color: '#555',
            textDecoration: 'underline',
          }}
        >
          Reset
        </button>
        <button
          onClick={onClose}
          style={{
            background: 'var(--primary)',
            color: 'white',
            border: 'none',
            borderRadius: 50,
            padding: '0.5rem 1.2rem',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
          }}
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
    <label
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        padding: '0.55rem 0.25rem',
        cursor: 'pointer',
        borderRadius: 8,
      }}
    >
      <div
        style={{
          width: 20,
          height: 20,
          borderRadius: 5,
          flexShrink: 0,
          border: checked ? '2px solid var(--primary)' : '2px solid #ccc',
          background: checked ? 'var(--primary)' : 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.15s',
        }}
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
      <input type="checkbox" checked={checked} onChange={onChange} style={{ display: 'none' }} />
      <span style={{ fontSize: '0.92rem', color: '#333', fontWeight: checked ? 700 : 500 }}>
        {label}
      </span>
    </label>
  );
}

function FilterPill({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 5,
        padding: '4px 10px',
        background: '#f1f5f9',
        borderRadius: 50,
        fontSize: '0.8rem',
        fontWeight: 600,
        color: '#475569',
      }}
    >
      {label}
      <button
        onClick={onRemove}
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: '#94a3b8',
          padding: 0,
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <X size={12} />
      </button>
    </span>
  );
}

const badgeStyle: React.CSSProperties = {
  background: 'var(--primary)',
  color: 'white',
  borderRadius: 50,
  minWidth: 20,
  height: 20,
  padding: '0 5px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '0.75rem',
  fontWeight: 800,
};

function chevronStyle(open: boolean): React.CSSProperties {
  return { transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' };
}

const videoCloseButtonStyle: React.CSSProperties = {
  position: 'absolute',
  top: 20,
  right: 20,
  background: 'rgba(255,255,255,0.2)',
  border: 'none',
  color: 'white',
  width: 40,
  height: 40,
  borderRadius: '50%',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 100001,
};
