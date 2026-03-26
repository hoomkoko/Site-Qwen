export const dynamic = "force-dynamic";
'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { useI18n } from '@/context/I18nContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useCart } from '@/context/CartContext';
import { toursApi, destinationsApi } from '@/lib/api-client';
import { Search, SearchX, Heart, Clock, Star, MapPin, ArrowRight, X, Play } from 'lucide-react';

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

  useEffect(() => {
    Promise.all([
      toursApi.list({ limit: '1000' }).catch(() => ({ tours: [] })),
      destinationsApi.list({ limit: '1000' }).catch(() => ({ destinations: [] })),
    ]).then(([toursRes, destsRes]) => {
      setAllTours((toursRes.tours || []).filter((t: any) => t.status === 'active' || !t.status));
      setDestinations(destsRes.destinations || destsRes || []);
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

  // Video Modal State
  const [activeVideo, setActiveVideo] = useState<string | null>(null);

  const getEmbedUrl = (url: string) => {
    if (!url) return '';
    if (url.includes('youtube.com/watch?v=')) return url.replace('watch?v=', 'embed/');
    if (url.includes('youtu.be/')) return url.replace('youtu.be/', 'youtube.com/embed/');
    return url;
  };

  // Sync URL params to state on client-side navigation
  useEffect(() => {
    const cat = searchParams.get('category');
    const loc = searchParams.get('location');
    const q = searchParams.get('q');
    if (cat) setSelectedCats([cat]);
    if (loc) setSelectedLocs([loc]);
    if (q) { setSearchQuery(q); setDebouncedQuery(q); }
  }, [searchParams]);

  const categories = useMemo(() => {
    const map = new Map<string, any>();
    allTours.forEach((t: any) => { if (t.category?.id) map.set(t.category.id, t.category); });
    return [...map.values()];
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
    else result.sort((a: any, b: any) => b.reviews - a.reviews);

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

  return (
    <>
      <section className="info-hero" style={{
        height: '40vh', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center',
        background: 'linear-gradient(135deg, var(--secondary) 0%, var(--primary) 100%)', color: 'white',
      }}>
        <div>
          <h1 style={{ fontSize: '3.5rem', fontFamily: "'Playfair Display', serif", marginBottom: '1rem' }}>{t('all_tours') || 'All Tours'}</h1>
          <p style={{ opacity: 0.8 }}>{t('explore_tours_sub') || 'Discover the best experiences in Istanbul and beyond.'}</p>
        </div>
      </section>

      <section className="container" style={{ padding: '4rem 0' }}>
        <div style={{ display: 'flex', gap: '3rem', alignItems: 'flex-start' }}>
          {/* Sidebar */}
          <aside style={{ width: 280, flexShrink: 0, position: 'sticky', top: 120 }}>
            <div style={{ background: 'white', borderRadius: 24, padding: '2rem', boxShadow: '0 5px 20px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              {/* Search */}
              <div>
                <div style={{ position: 'relative' }}>
                  <input type="text" placeholder={t('search_placeholder') || 'Search tours...'} value={searchQuery} onChange={e => handleSearchChange(e.target.value)}
                    style={{ width: '100%', padding: '0.8rem 1rem 0.8rem 2.5rem', borderRadius: 12, border: '1px solid #eee', outline: 'none' }} />
                  <Search size={16} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
                </div>
              </div>

              {/* Location */}
              <div>
                <h4 style={{ marginBottom: '0.8rem', fontWeight: 700, color: 'var(--secondary)' }}>{t('location') || 'Location'}</h4>
                {destinations.map((d: any) => (
                  <label key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, cursor: 'pointer', fontSize: '0.9rem' }}>
                    <input type="checkbox" checked={selectedLocs.includes(d.name)} onChange={() => toggleFilter(selectedLocs, d.name, setSelectedLocs)} />
                    {d.name}
                  </label>
                ))}
              </div>

              {/* Category */}
              <div>
                <h4 style={{ marginBottom: '0.8rem', fontWeight: 700, color: 'var(--secondary)' }}>{t('category') || 'Category'}</h4>
                {categories.map((cat: any) => (
                  <label key={cat.id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, cursor: 'pointer', fontSize: '0.9rem' }}>
                    <input type="checkbox" checked={selectedCats.includes(cat.name)} onChange={() => toggleFilter(selectedCats, cat.name, setSelectedCats)} />
                    {cat.name}
                  </label>
                ))}
              </div>

              {/* Duration */}
              <div>
                <h4 style={{ marginBottom: '0.8rem', fontWeight: 700, color: 'var(--secondary)' }}>{t('duration') || 'Duration'}</h4>
                {[['short', '0-3 hours'], ['medium', '3-6 hours'], ['long', '6+ hours']].map(([val, label]) => (
                  <label key={val} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, cursor: 'pointer', fontSize: '0.9rem' }}>
                    <input type="checkbox" checked={selectedDurs.includes(val)} onChange={() => toggleFilter(selectedDurs, val, setSelectedDurs)} />
                    {label}
                  </label>
                ))}
              </div>

              {/* Price */}
              <div>
                <h4 style={{ marginBottom: '0.8rem', fontWeight: 700, color: 'var(--secondary)' }}>{t('price') || 'Max Price'}</h4>
                <input type="range" min="0" max="500" value={maxPrice} onChange={e => setMaxPrice(Number(e.target.value))} style={{ width: '100%' }} />
                <span style={{ fontSize: '0.9rem', color: '#666' }}>€{maxPrice}</span>
              </div>

              <button onClick={clearAll} className="btn btn-outline" style={{ width: '100%', padding: '0.8rem' }}>{t('clear_filters') || 'Clear Filters'}</button>
            </div>
          </aside>

          {/* Grid */}
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <p style={{ fontWeight: 600 }}><span id="tour-count">{filtered.length}</span> {t('tours_found') || 'tours found'}</p>
              <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={{ padding: '0.6rem 1rem', borderRadius: 12, border: '1px solid #eee', fontWeight: 600 }}>
                <option value="recommended">{t('recommended') || 'Recommended'}</option>
                <option value="price-low">{t('price_low') || 'Price: Low to High'}</option>
                <option value="price-high">{t('price_high') || 'Price: High to Low'}</option>
                <option value="rating">{t('rating') || 'Top Rated'}</option>
              </select>
            </div>

            {filtered.length === 0 ? (
              <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '5rem 2rem', background: '#fafafa', borderRadius: 30, border: '2px dashed #eee' }}>
                <SearchX size={48} style={{ color: '#ccc', marginBottom: '1rem' }} />
                <h3 style={{ color: 'var(--secondary)' }}>{t('no_tours') || 'No tours found'}</h3>
                <p style={{ color: '#666' }}>{t('adjust_filters') || 'Try adjusting your filters.'}</p>
              </div>
            ) : (
              <div className="tour-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '2rem' }}>
                {filtered.map((tour: any) => (
                  <TourCard key={tour.id} tour={tour} allTours={allTours} formatPrice={formatPrice} t={t} setActiveVideo={setActiveVideo} />
                ))}
              </div>
            )}
          </div>
        </div>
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

function TourCard({ tour, allTours, formatPrice, t, setActiveVideo }: { tour: any; allTours: any[]; formatPrice: (p: number) => string; t: (k: string) => string; setActiveVideo: (url: string) => void }) {
  const { toggleWishlist, isInWishlist } = useCart();
  const wishlisted = isInWishlist(tour.id);

  let originalPrice = 0;
  if (tour.isGroupPackage && tour.packageTourIds?.length) {
    tour.packageTourIds.forEach((id: number) => {
      const sub = allTours.find((t: any) => t.id === id);
      if (sub) originalPrice += (sub.price || sub.basePrice || 0);
    });
  }

  return (
    <div className="tour-card" data-category={tour.category?.name}>
      <div className="tour-img">
        <Image src={tour.image || tour.mainImage} alt={tour.title} fill sizes="(max-width: 768px) 100vw, 33vw" style={{ objectFit: 'cover' }} />
        {tour.isGroupPackage ? (
          <div className="tour-badge" style={{ background: '#ff3b30' }}>🌟 Combo Deal</div>
        ) : (
          tour.badge && <div className="tour-badge">{t(tour.badge.toLowerCase().replace(/ /g, '_').replace(/-/g, '_'))}</div>
        )}
        {tour.videoUrl && (
          <button className="video-btn-small" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setActiveVideo(tour.videoUrl); }} style={{ position: 'absolute', top: 15, right: 55, background: 'rgba(255,255,255,0.9)', color: 'var(--primary)', width: 32, height: 32, borderRadius: '50%', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 10px rgba(0,0,0,0.1)', zIndex: 10 }}>
            <Play size={14} fill="currentColor" style={{ marginLeft: 2 }} />
          </button>
        )}
        <button className={`wishlist-btn${wishlisted ? ' active' : ''}`} onClick={(e) => { e.preventDefault(); toggleWishlist(tour.id); }}>
          <Heart size={18} />
        </button>
      </div>
      <div className="tour-details">
        <div className="tour-meta">
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={14} />{tour.location?.name}</span>
          <div className="tour-rating">
            <Star size={14} style={{ fill: '#ffb800', color: '#ffb800' }} />
            <span>{tour.rating}</span>
          </div>
        </div>
        <h3 className="tour-title" style={{ margin: '0.8rem 0', minHeight: '3.2rem', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', lineHeight: 1.2 }}>{tour.title}</h3>
        <div className="tour-footer">
          <div className="tour-price">
            {tour.isGroupPackage && originalPrice > tour.price && (
              <span style={{ textDecoration: 'line-through', color: '#94a3b8', fontSize: '0.8rem', display: 'block' }}>{formatPrice(originalPrice)}</span>
            )}
            <span style={{ display: tour.isGroupPackage ? 'inline' : 'block' }}>{t('from')} </span>
            <h4 style={{ display: 'inline', color: tour.isGroupPackage ? '#ff3b30' : 'inherit' }}>{formatPrice(tour.price || tour.basePrice)}</h4>
          </div>
          <Link href={`/tours/${tour.slug || tour.id}`} className="btn btn-primary" style={{ textDecoration: 'none' }}>{t('book_now')}</Link>
        </div>
      </div>
    </div>
  );
}
