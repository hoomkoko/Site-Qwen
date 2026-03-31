"use client";

import React, {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  ChevronDown,
  Clock,
  Compass,
  Filter,
  Heart,
  MapPin,
  Play,
  Search,
  Star,
  X,
  Zap,
} from "lucide-react";
import { useCurrency } from "@/context/CurrencyContext";
import { useI18n } from "@/context/I18nContext";
import { useCart } from "@/context/CartContext";
import "@/styles/tours-listing.css";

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
  { value: "short", label: "0-3 hours" },
  { value: "medium", label: "3-6 hours" },
  { value: "long", label: "6+ hours" },
];

const CATEGORY_COLORS: Record<string, { dot: string; text: string }> = {
  "Sunset Cruises": { dot: "#f59e0b", text: "#92400e" },
  "Dinner Shows": { dot: "#8b5cf6", text: "#5b21b6" },
  "Private Yachts": { dot: "#1e3a5f", text: "#1e3a5f" },
  "City Tours": { dot: "#309cc7", text: "#0c4a6e" },
  Activities: { dot: "#10b981", text: "#065f46" },
  "Day Trips": { dot: "#f97316", text: "#9a3412" },
  Cultural: { dot: "#ec4899", text: "#9d174d" },
  Adventure: { dot: "#ef4444", text: "#991b1b" },
};

function getCategoryColor(categoryName: string) {
  const match = Object.entries(CATEGORY_COLORS).find(
    ([key]) => key.toLowerCase() === categoryName.toLowerCase()
  );
  return match?.[1] ?? { dot: "#64748b", text: "#475569" };
}

function getEmbedUrl(url: string) {
  if (url.includes("youtube.com/watch?v=")) return url.replace("watch?v=", "embed/");
  if (url.includes("youtu.be/")) return url.replace("youtu.be/", "youtube.com/embed/");
  return url;
}

function toggleValue(values: string[], value: string) {
  return values.includes(value)
    ? values.filter((entry) => entry !== value)
    : [...values, value];
}

function buildQueryString(filters: ToursPageInitialFilters) {
  const params = new URLSearchParams();

  if (filters.searchQuery.trim()) params.set("q", filters.searchQuery.trim());
  if (filters.selectedCategories.length > 0) params.set("category", filters.selectedCategories.join(","));
  if (filters.selectedLocations.length > 0) params.set("location", filters.selectedLocations.join(","));
  if (filters.selectedDurations.length > 0) params.set("duration", filters.selectedDurations.join(","));
  if (filters.maxPrice < DEFAULT_MAX_PRICE) params.set("maxPrice", String(filters.maxPrice));
  if (filters.sortBy !== "recommended") params.set("sort", filters.sortBy);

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
    setSearchQuery("");
    setDebouncedQuery("");
    setSelectedCategories([]);
    setSelectedLocations([]);
    setSelectedDurations([]);
    setMaxPrice(DEFAULT_MAX_PRICE);
    setSortBy("recommended");
  }, []);

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const filterContent = (
    <>
      {/* Search */}
      <div className="tours-sidebar__section">
        <div className="tours-sidebar__section-body" style={{ paddingTop: '0.85rem' }}>
          <div style={{ position: 'relative' }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#aaa' }} />
            <input
              type="text"
              placeholder={t("search_placeholder") || "Search tours..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%', padding: '0.55rem 0.75rem 0.55rem 2.1rem', borderRadius: 10,
                border: '1.5px solid var(--border-default)', outline: 'none', fontSize: '0.88rem', background: '#fafafa',
              }}
            />
          </div>
        </div>
      </div>
      {/* Category */}
      <FilterSection title="Category" defaultOpen>
        {categories.map((cat) => (
          <label key={cat.id} className="tours-sidebar__check-item">
            <input type="checkbox" checked={selectedCategories.includes(cat.slug)} onChange={() => setSelectedCategories((c) => toggleValue(c, cat.slug))} />
            <span>{cat.name}</span>
            <em>{cat.count}</em>
          </label>
        ))}
      </FilterSection>
      {/* Price Range */}
      <FilterSection title="Price Range" defaultOpen>
        <div className="tours-sidebar__price-value">Up to €{maxPrice}</div>
        <input type="range" min={0} max={DEFAULT_MAX_PRICE} value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} className="tours-sidebar__price-range" />
        <div className="tours-sidebar__price-labels"><span>€0</span><span>€{DEFAULT_MAX_PRICE}</span></div>
      </FilterSection>
      {/* Duration */}
      <FilterSection title="Duration" defaultOpen>
        {DURATION_OPTIONS.map((opt) => (
          <label key={opt.value} className="tours-sidebar__check-item">
            <input type="checkbox" checked={selectedDurations.includes(opt.value)} onChange={() => setSelectedDurations((c) => toggleValue(c, opt.value))} />
            <span>{opt.label}</span>
          </label>
        ))}
      </FilterSection>
      {/* Location */}
      <FilterSection title="Location">
        {locations.map((loc) => (
          <label key={loc.id} className="tours-sidebar__check-item">
            <input type="checkbox" checked={selectedLocations.includes(loc.slug)} onChange={() => setSelectedLocations((c) => toggleValue(c, loc.slug))} />
            <span>{loc.name}</span>
            <em>{loc.count}</em>
          </label>
        ))}
      </FilterSection>
      {hasActiveFilters && (
        <button className="tours-sidebar__clear-btn" onClick={clearAll}>
          <X size={13} style={{ display: 'inline', verticalAlign: 'text-bottom' }} /> Clear all filters
        </button>
      )}
    </>
  );

  return (
    <>
      <div style={{ height: 70 }} />

      <section className="container" style={{ padding: "1.5rem 0 4rem" }}>
        {/* Results header bar */}
        <div className="tours-results-bar">
          <span className="tours-results-bar__count">
            Showing <strong>{initialTours.length}</strong> {initialTours.length === 1 ? 'experience' : 'experiences'}
            {selectedLocationNames.length === 1 && <> in <strong>{selectedLocationNames[0]}</strong></>}
          </span>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="tours-results-bar__sort">
            <option value="recommended">{t("recommended") || "Recommended"}</option>
            <option value="price-low">{t("price_low") || "Price: Low → High"}</option>
            <option value="price-high">{t("price_high") || "Price: High → Low"}</option>
            <option value="rating">{t("rating") || "Top Rated"}</option>
            <option value="newest">Newest</option>
          </select>
        </div>

        {/* Active filter chips */}
        {hasActiveFilters && (
          <div className="tours-active-filters">
            {selectedCategoryNames.map((name) => (
              <button key={name} className="tours-filter-chip" onClick={() => setSelectedCategories((c) => c.filter((s) => categories.find((cat) => cat.slug === s)?.name !== name))}>
                {name} <X size={12} />
              </button>
            ))}
            {selectedLocationNames.map((name) => (
              <button key={name} className="tours-filter-chip" onClick={() => setSelectedLocations((c) => c.filter((s) => locations.find((l) => l.slug === s)?.name !== name))}>
                {name} <X size={12} />
              </button>
            ))}
            {selectedDurations.map((d) => (
              <button key={d} className="tours-filter-chip" onClick={() => setSelectedDurations((c) => c.filter((e) => e !== d))}>
                {DURATION_OPTIONS.find((o) => o.value === d)?.label ?? d} <X size={12} />
              </button>
            ))}
            {maxPrice < DEFAULT_MAX_PRICE && (
              <button className="tours-filter-chip" onClick={() => setMaxPrice(DEFAULT_MAX_PRICE)}>
                Max €{maxPrice} <X size={12} />
              </button>
            )}
            {searchQuery.trim() && (
              <button className="tours-filter-chip" onClick={() => { setSearchQuery(""); setDebouncedQuery(""); }}>
                &quot;{searchQuery}&quot; <X size={12} />
              </button>
            )}
          </div>
        )}

        {/* Sidebar + Main layout */}
        <div className="tours-layout">
          <aside className="tours-sidebar">{filterContent}</aside>

          <div>
            {initialTours.length === 0 ? (
              <div className="tours-empty">
                <div className="tours-empty__icon"><Compass size={40} /></div>
                <h3 className="tours-empty__title">No experiences match your filters</h3>
                <p className="tours-empty__text">Try removing a filter or explore all available experiences.</p>
                {hasActiveFilters && (
                  <div className="tours-empty__chips">
                    {selectedCategoryNames.map((n) => (
                      <button key={n} className="tours-filter-chip" onClick={() => setSelectedCategories((c) => c.filter((s) => categories.find((cat) => cat.slug === s)?.name !== n))}>{n} <X size={12} /></button>
                    ))}
                    {selectedLocationNames.map((n) => (
                      <button key={n} className="tours-filter-chip" onClick={() => setSelectedLocations((c) => c.filter((s) => locations.find((l) => l.slug === s)?.name !== n))}>{n} <X size={12} /></button>
                    ))}
                  </div>
                )}
                <div className="tours-empty__cta-group">
                  <button className="tours-empty__cta tours-empty__cta--primary" onClick={clearAll}>Clear all filters</button>
                  <Link href="/tours" className="tours-empty__cta tours-empty__cta--ghost">Explore all experiences</Link>
                </div>
              </div>
            ) : (
              <>
                {/* Promo banner */}
                <div className="tours-promo-banner">
                  <div className="tours-promo-banner__text">
                    <p className="tours-promo-banner__eyebrow">SeaLand Club Exclusive</p>
                    <p className="tours-promo-banner__title">Build your own Istanbul package</p>
                    <p className="tours-promo-banner__desc">Mix and match tours and save more across your itinerary.</p>
                  </div>
                  <Link href="/packages" className="tours-promo-banner__cta">Build Package →</Link>
                </div>
                {/* Tour grid */}
                <div className="tour-grid">
                  {initialTours.map((tour) => (
                    <TourCardV2 key={tour.id} tour={tour} formatPrice={formatPrice} t={t} setActiveVideo={setActiveVideo} />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Mobile filter button */}
      <button className="tours-mobile-filter-btn" onClick={() => setMobileFiltersOpen(true)}>
        <Filter size={16} />
        Filter & Sort
        {totalActiveFilters > 0 && <span className="tours-mobile-filter-btn__badge">{totalActiveFilters}</span>}
      </button>

      {/* Mobile filter drawer */}
      {mobileFiltersOpen && (
        <>
          <div className="tours-filter-drawer-overlay" onClick={() => setMobileFiltersOpen(false)} />
          <div className="tours-filter-drawer">
            <div className="tours-filter-drawer__header">
              <h3>Filters</h3>
              <button onClick={() => setMobileFiltersOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div className="tours-filter-drawer__body">{filterContent}</div>
            <div className="tours-filter-drawer__footer">
              <button className="tours-filter-drawer__reset" onClick={clearAll}>Reset</button>
              <button className="tours-filter-drawer__apply" onClick={() => setMobileFiltersOpen(false)}>Show {initialTours.length} results</button>
            </div>
          </div>
        </>
      )}

      {/* Video overlay */}
      {activeVideo && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.9)", zIndex: 100000, display: "flex", alignItems: "center", justifyContent: "center" }}
          onClick={() => setActiveVideo(null)}
        >
          <button onClick={() => setActiveVideo(null)} style={videoCloseButtonStyle}><X size={20} /></button>
          <div style={{ width: "90%", maxWidth: 1000, aspectRatio: "16/9", background: "#000", borderRadius: 12, overflow: "hidden" }} onClick={(e) => e.stopPropagation()}>
            <iframe src={getEmbedUrl(activeVideo)} title="Tour Video" style={{ width: "100%", height: "100%", border: "none" }} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
          </div>
        </div>
      )}
    </>
  );
}

/* ───── Filter Section (collapsible) ───── */
function FilterSection({ title, defaultOpen = false, children }: { title: string; defaultOpen?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="tours-sidebar__section">
      <button className="tours-sidebar__section-header" onClick={() => setOpen(!open)} aria-expanded={open}>
        {title}
        <ChevronDown size={16} />
      </button>
      {open && <div className="tours-sidebar__section-body">{children}</div>}
    </div>
  );
}

/* ───── Redesigned Tour Card with footer price strip ───── */
function TourCardV2({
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
    () => [...new Set([tour.mainImage, ...tour.gallery, ...tour.sideImages].filter(Boolean))] as string[],
    [tour.gallery, tour.mainImage, tour.sideImages]
  );

  const hasDiscount = (tour.adultDiscount ?? 0) > 0 || (tour.basePriceDiscount ?? 0) > 0;
  const rawPrice = tour.adultPrice ?? tour.price;
  const discountPercent = tour.adultDiscount ?? tour.basePriceDiscount ?? 0;
  const displayPrice = hasDiscount ? rawPrice * (1 - discountPercent / 100) : rawPrice;
  const likelyToSellOut = tour.reviewCount >= 500 && tour.rating >= 4.7;
  const durationLabel =
    tour.durationHours != null
      ? tour.durationHours < 1
        ? `${Math.round(tour.durationHours * 60)} min`
        : `${tour.durationHours}h`
      : tour.durationText;

  return (
    <Link href={`/tours/${tour.slug || tour.id}`} className="tour-card-v2">
      {/* Image area */}
      <div className="tour-card-v2__image-wrap" onMouseLeave={() => setCarouselIndex(0)}>
        {images.map((src, i) => (
          <Image
            key={src + i}
            src={src}
            alt={`${tour.title} ${i + 1}`}
            fill
            sizes="(max-width:768px) 100vw, (max-width:1200px) 50vw, 25vw"
            style={{ opacity: carouselIndex === i ? 1 : 0, transition: "opacity 0.3s ease" }}
            loading="lazy"
          />
        ))}
        {images.length > 1 && (
          <div style={{ position: "absolute", inset: 0, display: "flex", zIndex: 5 }} onClick={(e) => e.preventDefault()}>
            {images.map((_, i) => (
              <div key={i} style={{ flex: 1, height: "100%" }} onMouseEnter={() => setCarouselIndex(i)} />
            ))}
          </div>
        )}
        {images.length > 1 && (
          <div className="tour-card-v2__carousel-dots">
            {images.map((_, i) => (
              <div key={i} className={`tour-card-v2__carousel-dot${carouselIndex === i ? " is-active" : ""}`} />
            ))}
          </div>
        )}

        {/* Badges */}
        {tour.badge && <span className="tour-card-v2__badge tour-card-v2__badge--default">{t(tour.badge.toLowerCase().replace(/ /g, "_"))}</span>}
        {likelyToSellOut && !tour.badge && <span className="tour-card-v2__badge tour-card-v2__badge--bestseller">Likely to Sell Out</span>}

        {/* Video button */}
        {tour.videoUrl && (
          <button
            className="tour-card-v2__video-btn"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setActiveVideo(tour.videoUrl!); }}
          >
            <Play size={13} fill="currentColor" style={{ marginLeft: 2 }} />
          </button>
        )}

        {/* Wishlist */}
        <button
          className={`tour-card-v2__wishlist${wishlisted ? " is-active" : ""}`}
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); void toggleWishlist(tour.id); }}
          aria-label="Toggle wishlist"
        >
          <Heart size={16} />
        </button>
      </div>

      {/* Body */}
      <div className="tour-card-v2__body">
        {tour.category?.name && (
          <div className="tour-card-v2__category" style={{ color: getCategoryColor(tour.category.name).text }}>
            <span className="tour-card-v2__category-dot" style={{ background: getCategoryColor(tour.category.name).dot }} />
            {tour.category.name}
          </div>
        )}

        <h3 className="tour-card-v2__title">{tour.title}</h3>

        <div className="tour-card-v2__meta">
          {durationLabel && (
            <span className="tour-card-v2__meta-item"><Clock size={13} /> {durationLabel}</span>
          )}
          {durationLabel && tour.location?.name && <span className="tour-card-v2__meta-divider">·</span>}
          {tour.location?.name && (
            <span className="tour-card-v2__meta-item"><MapPin size={13} /> {tour.location.name}</span>
          )}
        </div>

        <div className="tour-card-v2__rating">
          <Star size={14} />
          {tour.rating.toFixed(1)}
          {tour.reviewCount > 0 && <em>({tour.reviewCount.toLocaleString()})</em>}
        </div>

        {/* Tags: Free Cancellation, Instant Confirmation */}
        <div className="tour-card-v2__tags">
          <span className="tour-card-v2__tag tour-card-v2__tag--green"><Check size={11} /> Free Cancellation</span>
          <span className="tour-card-v2__tag tour-card-v2__tag--blue"><Zap size={11} /> Instant Confirmation</span>
        </div>
      </div>

      {/* Footer price strip */}
      <div className="tour-card-v2__footer">
        <div className="tour-card-v2__price-block">
          {hasDiscount && <span className="tour-card-v2__price-original">{formatPrice(rawPrice)}</span>}
          <span className="tour-card-v2__price-label">From</span>
          <span className={`tour-card-v2__price-value ${hasDiscount ? "tour-card-v2__price-value--discounted" : "tour-card-v2__price-value--normal"}`}>
            {formatPrice(displayPrice)}
          </span>
          {hasDiscount && <span className="tour-card-v2__price-save">Save {discountPercent}%</span>}
          <span className="tour-card-v2__price-per">per person</span>
        </div>
        <span className="tour-card-v2__book-btn">Book →</span>
      </div>
    </Link>
  );
}

const videoCloseButtonStyle: React.CSSProperties = {
  position: "absolute",
  top: 20,
  right: 20,
  background: "rgba(255,255,255,0.2)",
  border: "none",
  color: "white",
  width: 40,
  height: 40,
  borderRadius: "50%",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 100001,
};
