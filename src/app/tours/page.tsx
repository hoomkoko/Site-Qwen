'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { useI18n } from '@/context/I18nContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useCart } from '@/context/CartContext';
import { toursApi, destinationsApi } from '@/lib/api-client';
import { Search, SearchX, Heart, Clock, Star, MapPin, ArrowRight, X, Play, ChevronDown } from 'lucide-react';

export default function ToursPage() {
  return (
    <Suspense fallback={<div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>Loading...</div>}>
      <ToursPageContent />
    </Suspense>
  );
}

function ToursPageContent() {
  const { t } = useI18n();
  const { formatPrice } = useCurrency();
  const searchParams = useSearchParams();

  const [allTours, setAllTours] = useState<any[]>([]);
  const [destinations, setDestinations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      toursApi.list({ limit: '1000' }).catch(() => ({ tours: [] })),
      destinationsApi.list({ limit: '1000' }).catch(() => ({ destinations: [] })),
    ]).then(([toursRes, destsRes]) => {
      setAllTours((toursRes.tours || []).filter((t: any) => t.status === 'active' || !t.status));
      setDestinations(destsRes.destinations || destsRes || []);
      setLoading(false);
    });
  }, []);

  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [debouncedQuery, setDebouncedQuery] = useState(searchQuery);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const handleSearchChange = useCallback((val: string) => {
    setSearchQuery(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedQuery(val), 300);
  }, []);

  const [selectedLocs, setSelectedLocs] = useState<string[]>(() => {
    const loc = searchParams.get('location');
    return loc ? [loc] : [];
  });
  const [selectedCats, setSelectedCats] = useState<string[]>(() => {
    const cat = searchParams.get('category');
    return cat ? [cat] : [];
  });
  const [selectedDurs, setSelectedDurs] = useState<string[]>([]);
  const [maxPrice, setMaxPrice] = useState(500);
  const [sortBy, setSortBy] = useState('recommended');

  const [activeVideo, setActiveVideo] = useState<string | null>(null);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const toggleDropdown = (key: string) => setOpenDropdown(prev => prev === key ? null : key);
  const filterBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (filterBarRef.current && !filterBarRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []);

  const getEmbedUrl = (url: string) => {
    if (!url) return '';
    if (url.includes('youtube.com/watch?v=')) return url.replace('watch?v=', 'embed/');
    if (url.includes('youtu.be/')) return url.replace('youtu.be/', 'youtube.com/embed/');
    return url;
  };

  useEffect(() => {
    const cat = searchParams.get('category');
    const loc = searchParams.get('location');
    const q = searchParams.get('q');
    if (cat) setSelectedCats([cat]);
    if (loc) setSelectedLocs([loc]);
    if (q) { setSearchQuery(q); setDebouncedQuery(q); }
  }, [searchParams]);

  const categories = useMemo(() => {
    const names = new Set<string>();
    allTours.forEach((t: any) => { if (t.category?.name) names.add(t.category.name); });
    return [...names];
  }, [allTours]);

  const filtered = useMemo(() => {
    let result = allTours.filter((tour: any) => {
      const locMatch = selectedLocs.length === 0 || selectedLocs.includes(tour.location?.name);
      const catMatch = selectedCats.length === 0 || selectedCats.includes(tour.category?.name);
      const priceMatch = tour.price <= maxPrice;

      let durMatch = selectedDurs.length === 0;
      const hours = tour.durationHours || 2;
      if (selectedDurs.includes('short') && hours <= 3) durMatch = true;
      if (selectedDurs.includes('medium') && hours > 3 && hours <= 6) durMatch = true;
      if (selectedDurs.includes('long') && hours > 6) durMatch = true;

      const q = debouncedQuery.toLowerCase();
      const queryMatch = !q || tour.title.toLowerCase().includes(q) || tour.location?.name?.toLowerCase().includes(q) || tour.category?.name?.toLowerCase().includes(q);

      return locMatch && catMatch && priceMatch && durMatch && queryMatch;
    });

    if (sortBy === 'price-low') result.sort((a: any, b: any) => a.price - b.price);
    else if (sortBy === 'price-high') result.sort((a: any, b: any) => b.price - a.price);
    else if (sortBy === 'rating') result.sort((a: any, b: any) => b.rating - a.rating);
    else result.sort((a: any, b: any) => (b.reviewCount || b.reviews || 0) - (a.reviewCount || a.reviews || 0));

    return result;
  }, [allTours, selectedLocs, selectedCats, selectedDurs, maxPrice, debouncedQuery, sortBy]);

  const toggleFilter = (arr: string[], val: string, setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter(arr.includes(val) ? arr.filter(v => v !== val) : [...arr, val]);
  };

  const clearAll = () => {
    setSelectedLocs([]);
    setSelectedCats([]);
    setSelectedDurs([]);
    setMaxPrice(500);
    setSearchQuery('');
    setDebouncedQuery('');
  };

  const totalActiveFilters = selectedLocs.length + selectedCats.length + selectedDurs.length + (maxPrice < 500 ? 1 : 0);
  const hasActiveFilters = totalActiveFilters > 0 || !!searchQuery;

  const filterBtnStyle = (key: string, activeCount: number) => ({
    display: 'flex', alignItems: 'center', gap: '0.4rem',
    padding: '0.55rem 1.1rem', borderRadius: 50, cursor: 'pointer',
    fontWeight: 700, fontSize: '0.88rem', whiteSpace: 'nowrap' as const,
    transition: 'all 0.18s ease',
    border: activeCount > 0 ? '1.5px solid var(--secondary)' : openDropdown === key ? '1.5px solid #333' : '1.5px solid #d0d0d0',
    background: activeCount > 0 ? 'var(--secondary)' : 'white',
    color: activeCount > 0 ? 'white' : '#333',
    position: 'relative' as const,
  });

  return (
    <>
      {/* Spacer for fixed navbar */}
      <div style={{ height: 70 }} />

      {/* Filter bar */}
      <div style={{ background: 'white', borderBottom: '1px solid #eee', padding: '0.6rem 0', position: 'sticky', top: 70, zIndex: 200 }} ref={filterBarRef}>
        <div className="container">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>

            {/* Category */}
            <div style={{ position: 'relative' }}>
              <button onClick={() => toggleDropdown('category')} style={filterBtnStyle('category', selectedCats.length)}>
                Category
                {selectedCats.length > 0
                  ? <span style={{ background: 'var(--primary)', color: 'white', borderRadius: 50, minWidth: 20, height: 20, padding: '0 5px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 800 }}>{selectedCats.length}</span>
                  : <ChevronDown size={14} style={{ transform: openDropdown === 'category' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />}
              </button>
              {openDropdown === 'category' && (
                <DropdownPanel onClose={() => setOpenDropdown(null)} onReset={() => setSelectedCats([])} count={filtered.length}>
                  {categories.map((cat: string) => (
                    <CheckItem key={cat} label={cat} checked={selectedCats.includes(cat)} onChange={() => toggleFilter(selectedCats, cat, setSelectedCats)} />
                  ))}
                </DropdownPanel>
              )}
            </div>

            {/* Duration */}
            <div style={{ position: 'relative' }}>
              <button onClick={() => toggleDropdown('duration')} style={filterBtnStyle('duration', selectedDurs.length)}>
                Duration
                {selectedDurs.length > 0
                  ? <span style={{ background: 'var(--primary)', color: 'white', borderRadius: 50, minWidth: 20, height: 20, padding: '0 5px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 800 }}>{selectedDurs.length}</span>
                  : <ChevronDown size={14} style={{ transform: openDropdown === 'duration' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />}
              </button>
              {openDropdown === 'duration' && (
                <DropdownPanel onClose={() => setOpenDropdown(null)} onReset={() => setSelectedDurs([])} count={filtered.length}>
                  {[['short', '0–3 hours'], ['medium', '3–6 hours'], ['long', '6+ hours']].map(([val, label]) => (
                    <CheckItem key={val} label={label} checked={selectedDurs.includes(val)} onChange={() => toggleFilter(selectedDurs, val, setSelectedDurs)} />
                  ))}
                </DropdownPanel>
              )}
            </div>

            {/* Location */}
            <div style={{ position: 'relative' }}>
              <button onClick={() => toggleDropdown('location')} style={filterBtnStyle('location', selectedLocs.length)}>
                Location
                {selectedLocs.length > 0
                  ? <span style={{ background: 'var(--primary)', color: 'white', borderRadius: 50, minWidth: 20, height: 20, padding: '0 5px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 800 }}>{selectedLocs.length}</span>
                  : <ChevronDown size={14} style={{ transform: openDropdown === 'location' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />}
              </button>
              {openDropdown === 'location' && (
                <DropdownPanel onClose={() => setOpenDropdown(null)} onReset={() => setSelectedLocs([])} count={filtered.length}>
                  {destinations.map((d: any) => (
                    <CheckItem key={d.id} label={d.name} checked={selectedLocs.includes(d.name)} onChange={() => toggleFilter(selectedLocs, d.name, setSelectedLocs)} />
                  ))}
                </DropdownPanel>
              )}
            </div>

            {/* Max Price */}
            <div style={{ position: 'relative' }}>
              <button onClick={() => toggleDropdown('price')} style={filterBtnStyle('price', maxPrice < 500 ? 1 : 0)}>
                Max Price{maxPrice < 500 ? `: €${maxPrice}` : ''}
                {maxPrice >= 500 && <ChevronDown size={14} style={{ transform: openDropdown === 'price' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />}
              </button>
              {openDropdown === 'price' && (
                <DropdownPanel onClose={() => setOpenDropdown(null)} onReset={() => setMaxPrice(500)} count={filtered.length}>
                  <div style={{ padding: '0.25rem 0.5rem 0.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                      <span style={{ fontSize: '0.85rem', color: '#666' }}>Up to</span>
                      <span style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--secondary)' }}>€{maxPrice}</span>
                    </div>
                    <input type="range" min={0} max={500} value={maxPrice} onChange={e => setMaxPrice(Number(e.target.value))}
                      style={{ width: '100%', accentColor: 'var(--primary)' }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.4rem' }}>
                      <span style={{ fontSize: '0.75rem', color: '#aaa' }}>€0</span>
                      <span style={{ fontSize: '0.75rem', color: '#aaa' }}>€500</span>
                    </div>
                  </div>
                </DropdownPanel>
              )}
            </div>

            <div style={{ width: 1, height: 28, background: '#e0e0e0', flexShrink: 0 }} />

            {/* Search */}
            <div style={{ position: 'relative', flex: 1, maxWidth: 360 }}>
              <Search size={15} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: '#aaa' }} />
              <input type="text" placeholder={t('search_placeholder') || 'Search tours...'}
                value={searchQuery} onChange={e => handleSearchChange(e.target.value)}
                style={{ width: '100%', padding: '0.55rem 1rem 0.55rem 2.3rem', borderRadius: 50, border: '1.5px solid #e0e0e0', outline: 'none', fontSize: '0.88rem', background: '#fafafa' }} />
            </div>

            {/* Sort */}
            <select value={sortBy} onChange={e => setSortBy(e.target.value)}
              style={{ padding: '0.55rem 1rem', borderRadius: 50, border: '1.5px solid #e0e0e0', fontWeight: 600, fontSize: '0.85rem', background: '#fafafa', cursor: 'pointer', outline: 'none', marginLeft: 'auto' }}>
              <option value="recommended">{t('recommended') || 'Recommended'}</option>
              <option value="price-low">{t('price_low') || 'Price: Low → High'}</option>
              <option value="price-high">{t('price_high') || 'Price: High → Low'}</option>
              <option value="rating">{t('rating') || 'Top Rated'}</option>
            </select>

            {/* Clear all */}
            {hasActiveFilters && (
              <button onClick={clearAll} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '0.55rem 1rem', borderRadius: 50, border: '1.5px solid #e0e0e0', background: 'white', cursor: 'pointer', fontSize: '0.83rem', fontWeight: 600, color: '#888', whiteSpace: 'nowrap' }}>
                <X size={13} /> Clear all
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tour grid */}
      <section className="container" style={{ padding: '2rem 0 4rem' }}>
        <p style={{ fontWeight: 600, marginBottom: '1.5rem', color: '#666', fontSize: '0.9rem' }}>
          <span>{filtered.length}</span> {t('tours_found') || 'tours found'}
        </p>

        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 2rem', background: 'white', borderRadius: 24, border: '1px solid #f1f5f9', boxShadow: '0 4px 24px rgba(0,0,0,0.04)' }}>
            <div style={{ width: 88, height: 88, borderRadius: '50%', background: 'linear-gradient(135deg, #e0f2fe, #f0f9ff)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
              <SearchX size={40} style={{ color: 'var(--primary)' }} />
            </div>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.5rem', color: 'var(--secondary)', marginBottom: '0.5rem', fontWeight: 700 }}>
              No tours match your filters
            </h3>
            <p style={{ color: '#64748b', fontSize: '0.95rem', maxWidth: 380, margin: '0 auto 1.75rem', lineHeight: 1.6 }}>
              Try broadening your search — remove a filter or two and explore what&apos;s available.
            </p>
            {hasActiveFilters && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', justifyContent: 'center', marginBottom: '1.75rem' }}>
                {selectedCats.map(c => (
                  <span key={c} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 10px', background: '#f1f5f9', borderRadius: 50, fontSize: '0.8rem', fontWeight: 600, color: '#475569' }}>
                    {c} <button onClick={() => setSelectedCats(v => v.filter(x => x !== c))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0, display: 'flex', alignItems: 'center' }}><X size={12} /></button>
                  </span>
                ))}
                {selectedLocs.map(l => (
                  <span key={l} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 10px', background: '#f1f5f9', borderRadius: 50, fontSize: '0.8rem', fontWeight: 600, color: '#475569' }}>
                    {l} <button onClick={() => setSelectedLocs(v => v.filter(x => x !== l))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0, display: 'flex', alignItems: 'center' }}><X size={12} /></button>
                  </span>
                ))}
                {selectedDurs.map(d => (
                  <span key={d} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 10px', background: '#f1f5f9', borderRadius: 50, fontSize: '0.8rem', fontWeight: 600, color: '#475569' }}>
                    {d === 'short' ? '0–3 hrs' : d === 'medium' ? '3–6 hrs' : '6+ hrs'} <button onClick={() => setSelectedDurs(v => v.filter(x => x !== d))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0, display: 'flex', alignItems: 'center' }}><X size={12} /></button>
                  </span>
                ))}
              </div>
            )}
            <button onClick={clearAll} className="btn btn-primary" style={{ fontSize: '0.95rem' }}>
              Clear all filters
            </button>
          </div>
        ) : loading ? (
          <div className="tour-grid">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="skeleton-card">
                <div className="skeleton-img" />
                <div style={{ padding: '0.75rem 0.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div className="skeleton-line" style={{ width: '35%', height: 10 }} />
                  <div className="skeleton-line" style={{ width: '90%', height: 14 }} />
                  <div className="skeleton-line" style={{ width: '70%', height: 14 }} />
                  <div className="skeleton-line" style={{ width: '55%', height: 12 }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                    <div className="skeleton-line" style={{ width: '40%', height: 12 }} />
                    <div className="skeleton-line" style={{ width: '25%', height: 18 }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Package Builder promo banner */}
            <div style={{ background: 'linear-gradient(135deg, var(--secondary) 0%, var(--primary) 100%)', borderRadius: 16, padding: '1.25rem 1.5rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
              <div>
                <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>SeaLand Club Exclusive</p>
                <p style={{ color: 'white', fontWeight: 800, fontSize: '1.05rem', marginBottom: 2 }}>Build your own Istanbul package</p>
                <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.82rem' }}>Mix &amp; match tours — save up to 15% on 3+ experiences</p>
              </div>
              <Link href="/packages" style={{ background: 'white', color: 'var(--secondary)', padding: '0.65rem 1.4rem', borderRadius: 25, fontWeight: 800, fontSize: '0.88rem', textDecoration: 'none', flexShrink: 0, transition: 'all 0.18s', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
                Build Package →
              </Link>
            </div>
            <div className="tour-grid">
              {filtered.map((tour: any) => (
                <TourCard key={tour.id} tour={tour} allTours={allTours} formatPrice={formatPrice} t={t} setActiveVideo={setActiveVideo} />
              ))}
            </div>
          </>
        )}
      </section>

      {/* Video Modal */}
      {activeVideo && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.9)', zIndex: 100000, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setActiveVideo(null)}>
          <button onClick={() => setActiveVideo(null)}
            style={{ position: 'absolute', top: 20, right: 20, background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: 40, height: 40, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100001 }}>
            <X size={20} />
          </button>
          <div style={{ width: '90%', maxWidth: '1000px', aspectRatio: '16/9', background: '#000', borderRadius: 12, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <iframe
              src={getEmbedUrl(activeVideo)}
              title="Tour Video"
              style={{ width: '100%', height: '100%', border: 'none' }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            ></iframe>
          </div>
        </div>
      )}
    </>
  );
}

/* ── Category color map ── */
const CATEGORY_COLORS: Record<string, { dot: string; bg: string; text: string }> = {
  'Sunset Cruises':   { dot: '#f59e0b', bg: '#fef3c7', text: '#92400e' },
  'Dinner Shows':     { dot: '#8b5cf6', bg: '#ede9fe', text: '#5b21b6' },
  'Private Yachts':   { dot: '#1e3a5f', bg: '#dbeafe', text: '#1e3a5f' },
  'City Tours':       { dot: '#309cc7', bg: '#e0f2fe', text: '#0c4a6e' },
  'Activities':       { dot: '#10b981', bg: '#d1fae5', text: '#065f46' },
  'Day Trips':        { dot: '#f97316', bg: '#ffedd5', text: '#9a3412' },
  'Cultural':         { dot: '#ec4899', bg: '#fce7f3', text: '#9d174d' },
  'Adventure':        { dot: '#ef4444', bg: '#fee2e2', text: '#991b1b' },
};
const DEFAULT_CATEGORY_COLOR = { dot: '#64748b', bg: '#f1f5f9', text: '#475569' };
function getCategoryColor(category: string) {
  if (!category) return DEFAULT_CATEGORY_COLOR;
  const key = Object.keys(CATEGORY_COLORS).find(k => k.toLowerCase() === category.toLowerCase());
  return key ? CATEGORY_COLORS[key] : DEFAULT_CATEGORY_COLOR;
}

function TourCard({ tour, allTours, formatPrice, t, setActiveVideo }: { tour: any; allTours: any[]; formatPrice: (p: number) => string; t: (k: string) => string; setActiveVideo: (url: string) => void }) {
  const { toggleWishlist, isInWishlist } = useCart();
  const wishlisted = isInWishlist(tour.id);
  const [carouselIdx, setCarouselIdx] = useState(0);

  const originalPrice = useMemo(() => {
    if (!tour.isGroupPackage || !tour.packageTourIds?.length) return 0;
    let price = 0;
    tour.packageTourIds.forEach((id: number) => {
      const sub = allTours.find((t: any) => t.id === id);
      if (sub) price += (sub.price || sub.basePrice || 0);
    });
    return price;
  }, [tour.isGroupPackage, tour.packageTourIds, allTours]);

  const catName = tour.category?.name || '';
  const locName = tour.location?.name || '';

  const durationLabel = tour.durationHours
    ? tour.durationHours < 1
      ? `${Math.round(tour.durationHours * 60)} minutes`
      : `${tour.durationHours} hour${tour.durationHours > 1 ? 's' : ''}`
    : null;

  const carouselImages: string[] = useMemo(() => {
    const imgs = [tour.mainImage || tour.image, ...(tour.gallery || []), ...(tour.sideImages || [])];
    return [...new Set(imgs.filter(Boolean))].slice(0, 5) as string[];
  }, [tour]);

  const hasDiscount = tour.adultDiscount > 0 || tour.basePriceDiscount > 0;
  const rawPrice = tour.adultPrice || tour.price || tour.basePrice || 0;
  const discountPct = tour.adultDiscount || tour.basePriceDiscount || 0;
  const displayPrice = hasDiscount ? rawPrice * (1 - discountPct / 100) : rawPrice;

  const reviewCount = tour.reviewCount || tour.reviews || 0;
  const likelyToSellOut = reviewCount >= 500 && tour.rating >= 4.7;

  return (
    <Link href={`/tours/${tour.slug || tour.id}`} className="tour-card gyg-card" data-category={catName} style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column' }}>
      {/* Image Carousel */}
      <div className="tour-img" style={{ borderRadius: '16px', overflow: 'hidden', flexShrink: 0, position: 'relative', height: 220 }}
        onMouseLeave={() => setCarouselIdx(0)}>
        {carouselImages.map((src, i) => (
          <Image
            key={i}
            src={src}
            alt={`${tour.title} ${i + 1}`}
            fill
            sizes="(max-width:768px) 100vw, (max-width:1200px) 50vw, 25vw"
            style={{ objectFit: 'cover', opacity: carouselIdx === i ? 1 : 0, transition: 'opacity 0.3s ease' }}
            loading="lazy"
          />
        ))}
        {carouselImages.length > 1 && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', zIndex: 5 }} onClick={e => e.preventDefault()}>
            {carouselImages.map((_, i) => (
              <div key={i} style={{ flex: 1, height: '100%' }} onMouseEnter={() => setCarouselIdx(i)} />
            ))}
          </div>
        )}
        {carouselImages.length > 1 && (
          <div style={{ position: 'absolute', bottom: 8, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 4, zIndex: 6 }}>
            {carouselImages.map((_, i) => (
              <div key={i} style={{ width: carouselIdx === i ? 14 : 5, height: 5, borderRadius: 3, background: 'white', opacity: carouselIdx === i ? 1 : 0.6, transition: 'all 0.2s ease' }} />
            ))}
          </div>
        )}

        {tour.isGroupPackage ? (
          <div className="tour-badge" style={{ background: '#ff3b30' }}>Combo Deal</div>
        ) : (
          tour.badge && <div className="tour-badge">{t(tour.badge.toLowerCase().replace(/ /g, '_').replace(/-/g, '_'))}</div>
        )}

        {likelyToSellOut && !tour.badge && !tour.isGroupPackage && (
          <div style={{ position: 'absolute', top: 10, left: 10, background: 'linear-gradient(135deg, #f59e0b, #ef4444)', color: 'white', fontSize: '0.62rem', fontWeight: 800, padding: '3px 9px', borderRadius: 20, textTransform: 'uppercase', letterSpacing: '0.05em', zIndex: 7 }}>
            Likely to Sell Out
          </div>
        )}

        {tour.videoUrl && (
          <button className="video-btn-small" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setActiveVideo(tour.videoUrl); }}
            style={{ position: 'absolute', top: 12, right: 58, background: 'rgba(255,255,255,0.9)', color: 'var(--primary)', width: 30, height: 30, borderRadius: '50%', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.15)', zIndex: 10 }}>
            <Play size={13} fill="currentColor" style={{ marginLeft: 2 }} />
          </button>
        )}
        <button className={`wishlist-btn${wishlisted ? ' active' : ''}`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleWishlist(tour.id); }}>
          <Heart size={18} />
        </button>
      </div>

      {/* Card body */}
      <div style={{ padding: '0.75rem 0.25rem 0.25rem', display: 'flex', flexDirection: 'column' }}>
        {catName && (() => {
          const c = getCategoryColor(catName);
          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: '0.3rem' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: c.dot, flexShrink: 0, display: 'inline-block' }} />
              <span style={{ fontSize: '0.68rem', fontWeight: 700, color: c.text, textTransform: 'uppercase', letterSpacing: '0.07em', fontFamily: 'var(--font-ui, sans-serif)' }}>
                {catName}
              </span>
            </div>
          );
        })()}

        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--secondary)', lineHeight: 1.25, letterSpacing: '-0.2px', marginBottom: '0.4rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {tour.title}
        </h3>

        <p style={{ fontSize: '0.82rem', color: '#666', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
          {durationLabel && <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}><Clock size={13} />{durationLabel}</span>}
          {durationLabel && locName && <span style={{ color: '#ccc' }}>•</span>}
          {locName && <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}><MapPin size={13} />{locName}</span>}
        </p>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <Star size={14} style={{ fill: 'var(--accent-warm)', color: 'var(--accent-warm)', flexShrink: 0 }} />
            <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--secondary)' }}>{tour.rating}</span>
            {reviewCount > 0 && <span style={{ fontSize: '0.78rem', color: '#888' }}>({reviewCount.toLocaleString()})</span>}
          </div>

          <div style={{ textAlign: 'right' }}>
            {(tour.isGroupPackage && originalPrice > tour.price) && (
              <div style={{ textDecoration: 'line-through', color: '#aaa', fontSize: '0.75rem', marginBottom: '1px' }}>{formatPrice(originalPrice)}</div>
            )}
            {hasDiscount && (
              <div style={{ textDecoration: 'line-through', color: '#aaa', fontSize: '0.75rem', marginBottom: '1px' }}>{formatPrice(rawPrice)}</div>
            )}
            <div style={{
              fontSize: '0.62rem', fontWeight: 700, color: '#94a3b8',
              textTransform: 'uppercase', letterSpacing: '0.08em',
              lineHeight: 1, marginBottom: '2px',
              fontFamily: 'var(--font-ui, sans-serif)',
            }}>{t('from') || 'From'}</div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, color: (tour.isGroupPackage || hasDiscount) ? '#e53e3e' : 'var(--accent-warm)', lineHeight: 1 }}>
              {formatPrice(displayPrice)}
            </div>
            {hasDiscount && (
              <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#16a34a', marginTop: 2 }}>Save {discountPct}%</div>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

/* ─── Filter Dropdown Panel ─── */
function DropdownPanel({ children, onClose, onReset, count }: { children: React.ReactNode; onClose: () => void; onReset: () => void; count: number }) {
  return (
    <div style={{
      position: 'absolute', top: 'calc(100% + 8px)', left: 0,
      background: 'white', borderRadius: 16, minWidth: 260,
      boxShadow: '0 8px 40px rgba(0,0,0,0.14)', border: '1px solid #eee',
      zIndex: 500, animation: 'dropIn 0.18s ease',
      display: 'flex', flexDirection: 'column',
    }}>
      <div style={{ padding: '1rem 1.25rem 0.5rem', borderBottom: '1px solid #f0f0f0' }}>
        {children}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1.25rem' }}>
        <button onClick={onReset} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.83rem', fontWeight: 700, color: '#555', textDecoration: 'underline' }}>
          Reset
        </button>
        <button onClick={onClose} style={{ background: 'var(--primary)', color: 'white', border: 'none', borderRadius: 50, padding: '0.5rem 1.2rem', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}>
          Show {count} results
        </button>
      </div>
    </div>
  );
}

function CheckItem({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.25rem', cursor: 'pointer', borderRadius: 8, transition: 'background 0.15s' }}
      onMouseEnter={e => (e.currentTarget.style.background = '#f7f7f7')}
      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
      <div style={{
        width: 20, height: 20, borderRadius: 5, flexShrink: 0,
        border: checked ? '2px solid var(--primary)' : '2px solid #ccc',
        background: checked ? 'var(--primary)' : 'white',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transition: 'all 0.15s',
      }}>
        {checked && <svg width="11" height="9" viewBox="0 0 11 9" fill="none"><path d="M1 4L4 7.5L10 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
      </div>
      <input type="checkbox" checked={checked} onChange={onChange} style={{ display: 'none' }} />
      <span style={{ fontSize: '0.92rem', color: '#333', fontWeight: checked ? 700 : 500 }}>{label}</span>
    </label>
  );
}
