'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useI18n } from '@/context/I18nContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useCart } from '@/context/CartContext';
import { State } from '@/lib/state';
import { Search, SearchX, Heart, Clock, Star, MapPin, ArrowRight, X } from 'lucide-react';

export default function ToursPage() {
  const { t } = useI18n();
  const { formatPrice } = useCurrency();
  const searchParams = useSearchParams();

  const allTours = State.getTours();
  const destinations = State.getDestinations();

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

  // Sync URL params to state on client-side navigation
  useEffect(() => {
    const cat = searchParams.get('category');
    const loc = searchParams.get('location');
    const q = searchParams.get('q');
    if (cat) setSelectedCats([cat]);
    if (loc) setSelectedLocs([loc]);
    if (q) { setSearchQuery(q); setDebouncedQuery(q); }
  }, [searchParams]);

  const categories = useMemo(() => [...new Set(allTours.map((t: any) => t.category))], [allTours]);

  const filtered = useMemo(() => {
    let result = allTours.filter((tour: any) => {
      const locMatch = selectedLocs.length === 0 || selectedLocs.includes(tour.location);
      const catMatch = selectedCats.length === 0 || selectedCats.includes(tour.category);
      const priceMatch = tour.price <= maxPrice;

      let durMatch = selectedDurs.length === 0;
      const hours = tour.durationHours || 2;
      if (selectedDurs.includes('short') && hours <= 3) durMatch = true;
      if (selectedDurs.includes('medium') && hours > 3 && hours <= 6) durMatch = true;
      if (selectedDurs.includes('long') && hours > 6) durMatch = true;

      const q = debouncedQuery.toLowerCase();
      const queryMatch = !q || tour.title.toLowerCase().includes(q) || tour.location?.toLowerCase().includes(q) || tour.category.toLowerCase().includes(q);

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
                  <label key={cat} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, cursor: 'pointer', fontSize: '0.9rem' }}>
                    <input type="checkbox" checked={selectedCats.includes(cat)} onChange={() => toggleFilter(selectedCats, cat, setSelectedCats)} />
                    {cat}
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
                  <TourCard key={tour.id} tour={tour} formatPrice={formatPrice} t={t} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

function TourCard({ tour, formatPrice, t }: { tour: any; formatPrice: (p: number) => string; t: (k: string) => string }) {
  const { toggleWishlist, isInWishlist } = useCart();
  const wishlisted = isInWishlist(tour.id);

  return (
    <div className="tour-card" data-category={tour.category}>
      <div className="tour-img">
        <img src={tour.image} alt={tour.title} loading="lazy" />
        {tour.badge && <div className="tour-badge">{t(tour.badge.toLowerCase().replace(/ /g, '_').replace(/-/g, '_'))}</div>}
        <button className={`wishlist-btn${wishlisted ? ' active' : ''}`} onClick={(e) => { e.preventDefault(); toggleWishlist(tour.id); }}>
          <Heart size={18} />
        </button>
      </div>
      <div className="tour-details">
        <div className="tour-meta">
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={14} />{t(tour.location.toLowerCase())}</span>
          <div className="tour-rating">
            <Star size={14} style={{ fill: '#ffb800', color: '#ffb800' }} />
            <span>{tour.rating}</span>
          </div>
        </div>
        <h3 className="tour-title" style={{ margin: '0.8rem 0', minHeight: '3.2rem', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', lineHeight: 1.2 }}>{tour.title}</h3>
        <div className="tour-footer">
          <div className="tour-price">
            <span>{t('from')}</span>
            <h4>{formatPrice(tour.price)}</h4>
          </div>
          <Link href={`/tours/${tour.id}`} className="btn btn-primary" style={{ textDecoration: 'none' }}>{t('book_now')}</Link>
        </div>
      </div>
    </div>
  );
}
