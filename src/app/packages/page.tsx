'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toursApi } from '@/lib/api-client';
import { useCart } from '@/context/CartContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useI18n } from '@/context/I18nContext';
import { toast } from '@/components/Toast';
import { X, ShoppingCart, Tag, Info, Ship, UtensilsCrossed, Camera, MapPin } from 'lucide-react';

/* eslint-disable @typescript-eslint/no-explicit-any */

/* Discount tiers */
const DISCOUNT_TIERS = [
  { min: 1, max: 1, pct: 0,  label: null },
  { min: 2, max: 2, pct: 10, label: '10% off 2 tours' },
  { min: 3, max: 99,pct: 15, label: '15% off 3+ tours' },
];

function getDiscount(count: number): { pct: number; label: string | null } {
  return DISCOUNT_TIERS.find(t => count >= t.min && count <= t.max) || DISCOUNT_TIERS[0];
}

/* Category config */
const CATEGORIES = [
  { key: 'cruise',  label: 'Bosphorus Cruises',    icon: Ship,           tags: ['cruise', 'boat', 'bosphorus', 'sea'] },
  { key: 'dining',  label: 'Dinner & Food Tours',  icon: UtensilsCrossed,tags: ['dinner', 'food', 'lunch', 'culinary'] },
  { key: 'culture', label: 'Culture & Sightseeing',icon: MapPin,         tags: ['palace', 'museum', 'tour', 'culture', 'historic'] },
  { key: 'photo',   label: 'Photo & Experiences',  icon: Camera,         tags: ['photo', 'sunset', 'vip', 'private'] },
];

function categorizeTour(tour: any): string {
  const title = (tour.title || '').toLowerCase();
  const desc  = (tour.subtitle || tour.description || '').toLowerCase();
  const cat   = (tour.category?.name || '').toLowerCase();
  const text  = title + ' ' + desc + ' ' + cat;
  for (const c of CATEGORIES) {
    if (c.tags.some(tag => text.includes(tag))) return c.key;
  }
  return 'culture';
}

export default function PackageBuilderPage() {
  const router = useRouter();
  const { addToCart } = useCart();
  const { formatPrice } = useCurrency();
  const { t } = useI18n();

  const [allTours, setAllTours] = useState<any[]>([]);
  const [selected, setSelected] = useState<any[]>([]);
  const [guests, setGuests] = useState(2);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    toursApi.list().then((res: any) => {
      const tours = (res.tours || res || []).filter((t: any) => t.price || t.basePrice);
      setAllTours(tours);
    }).catch(() => { toast('Turlar yüklenemedi', 'error'); }).finally(() => setLoading(false));
  }, []);

  const toggle = (tour: any) => {
    setSelected(prev =>
      prev.find(t => t.id === tour.id)
        ? prev.filter(t => t.id !== tour.id)
        : [...prev, tour]
    );
  };

  /* Pricing */
  const subtotal = selected.reduce((sum, t) => sum + (t.price || t.basePrice || 0) * guests, 0);
  const { pct, label: discLabel } = getDiscount(selected.length);
  const discount = Math.round(subtotal * pct / 100);
  const total    = subtotal - discount;

  /* Add all to cart */
  const handleAddToCart = () => {
    if (selected.length < 2) { toast(t('pick_2_tours') || 'Pick at least 2 tours to build a package.', 'warning'); return; }
    const today = new Date().toISOString().split('T')[0];
    selected.forEach((tour) => {
      addToCart({
        tourId: tour.id,
        title: tour.title,
        image: tour.mainImage,
        price: (tour.price || tour.basePrice || 0) * guests,
        date: today,
        adultCount: guests,
        childCount: 0,
        packageDiscount: pct,
        total: Math.round((tour.price || tour.basePrice || 0) * guests * (1 - pct / 100)),
      });
    });
    toast(`${selected.length} tours added to cart${pct > 0 ? ` with ${pct}% package discount!` : '!'}`, 'success');
    router.push('/cart');
  };

  /* Grouped by category */
  const grouped = useMemo(() => {
    const map: Record<string, any[]> = {};
    CATEGORIES.forEach(c => { map[c.key] = []; });
    allTours.forEach((t: any) => {
      const cat = categorizeTour(t);
      if (!map[cat]) map[cat] = [];
      map[cat].push(t);
    });
    return map;
  }, [allTours]);

  if (loading) {
    return (
      <div className="pkg-builder-page">
        <div className="pkg-builder-container" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <div style={{ width: 40, height: 40, border: '3px solid #e2e8f0', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 1rem' }} />
          <p style={{ color: '#64748b' }}>Loading tours...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="pkg-builder-page">
      <div className="pkg-builder-container">
        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.5rem' }}>
            <Link href="/" style={{ color: '#94a3b8', textDecoration: 'none' }}>Home</Link> / <Link href="/tours" style={{ color: '#94a3b8', textDecoration: 'none' }}>Tours</Link> / Package Builder
          </div>
          <h1 className="pkg-builder-title">{t('build_package') || 'Build Your Istanbul Package'}</h1>
          <p className="pkg-builder-subtitle">
            Mix and match tours — get <strong>10% off 2 tours</strong> or <strong>15% off 3+</strong>
          </p>

          {/* Discount tier indicators */}
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            {[
              { count: 1, label: '1 tour',  pct: 0,  icon: '🎫' },
              { count: 2, label: '2 tours', pct: 10, icon: '🎟️' },
              { count: 3, label: '3+ tours',pct: 15, icon: '🏆' },
            ].map(tier => (
              <div key={tier.count} style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '0.4rem 0.9rem',
                borderRadius: 20,
                border: `2px solid ${selected.length >= tier.count ? 'var(--primary)' : '#e2e8f0'}`,
                background: selected.length >= tier.count ? '#f0f9ff' : 'white',
                fontSize: '0.78rem', fontWeight: 700,
                color: selected.length >= tier.count ? 'var(--primary)' : '#94a3b8',
                transition: 'all 0.18s',
              }}>
                {tier.icon} {tier.label} {tier.pct > 0 && `— ${tier.pct}% off`}
              </div>
            ))}
          </div>
        </div>

        <div className="pkg-builder-grid">
          {/* Left: tour picker */}
          <div>
            {/* Guests selector */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '1.5rem', background: 'white', padding: '0.85rem 1.25rem', borderRadius: 12, border: '1px solid #e5e7eb' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--secondary)' }}>{t('guests') || 'Guests'}:</span>
              <button onClick={() => setGuests(g => Math.max(1, g - 1))} style={{ width: 30, height: 30, border: '1.5px solid #e2e8f0', borderRadius: 8, background: 'white', cursor: 'pointer', fontWeight: 800, fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>−</button>
              <span style={{ fontWeight: 800, fontSize: '1rem', minWidth: 20, textAlign: 'center', color: 'var(--secondary)' }}>{guests}</span>
              <button onClick={() => setGuests(g => g + 1)} style={{ width: 30, height: 30, border: '1.5px solid #e2e8f0', borderRadius: 8, background: 'white', cursor: 'pointer', fontWeight: 800, fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</button>
              <span style={{ fontSize: '0.78rem', color: '#94a3b8', marginLeft: 4 }}>adult{guests !== 1 ? 's' : ''}</span>
            </div>

            {/* Category sections */}
            {CATEGORIES.map(cat => {
              const tours = grouped[cat.key] || [];
              if (tours.length === 0) return null;
              const Icon = cat.icon;
              return (
                <div key={cat.key} className="pkg-category-section">
                  <p className="pkg-category-label">
                    <Icon size={13} /> {cat.label}
                  </p>
                  <div className="pkg-tours-grid">
                    {tours.map((tour: any) => {
                      const isSelected = Boolean(selected.find(t => t.id === tour.id));
                      const price = tour.price || tour.basePrice || 0;
                      return (
                        <div
                          key={tour.id}
                          className={`pkg-tour-card${isSelected ? ' pkg-tour-card--selected' : ''}`}
                          onClick={() => toggle(tour)}
                        >
                          {tour.mainImage && (
                            <img src={tour.mainImage} alt={tour.title} className="pkg-tour-img" />
                          )}
                          <div className="pkg-tour-body">
                            <p className="pkg-tour-name">{tour.title}</p>
                            <p className="pkg-tour-price">{formatPrice(price)} <span style={{ fontWeight: 500, color: '#94a3b8' }}>/pp</span></p>
                            {tour.duration && <p className="pkg-tour-duration">⏱ {tour.duration}</p>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: summary */}
          <div className="pkg-sidebar-card">
            <h3 className="pkg-sidebar-title">
              <Tag size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 6 }} />
              {t('your_package') || 'Your Package'}
            </h3>

            {selected.length === 0 ? (
              <div className="pkg-empty-state">
                <ShoppingCart size={32} strokeWidth={1.5} style={{ margin: '0 auto 0.5rem', display: 'block', opacity: 0.3 }} />
                <p>{t('pick_tours') || 'Pick tours on the left to build your package'}</p>
              </div>
            ) : (
              <>
                {pct > 0 && <span className="pkg-discount-badge">🎉 {discLabel}</span>}

                <div className="pkg-selected-list">
                  {selected.map(tour => {
                    const price = (tour.price || tour.basePrice || 0) * guests;
                    return (
                      <div key={tour.id} className="pkg-selected-item">
                        {tour.mainImage && (
                          <img src={tour.mainImage} alt="" className="pkg-selected-item-img" />
                        )}
                        <span className="pkg-selected-item-name">{tour.title}</span>
                        <span className="pkg-selected-item-price">{formatPrice(price)}</span>
                        <button className="pkg-remove-btn" onClick={e => { e.stopPropagation(); toggle(tour); }}>
                          <X size={13} />
                        </button>
                      </div>
                    );
                  })}
                </div>

                <hr className="pkg-divider" />

                <div className="pkg-pricing-row">
                  <span>Subtotal ({guests} guest{guests !== 1 ? 's' : ''})</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                {pct > 0 && (
                  <div className="pkg-pricing-row pkg-pricing-row--discount">
                    <span>Package discount ({pct}%)</span>
                    <span>−{formatPrice(discount)}</span>
                  </div>
                )}
                <div className="pkg-pricing-row pkg-pricing-row--total">
                  <span>{t('total') || 'Total'}</span>
                  <span>{formatPrice(total)}</span>
                </div>
                <p style={{ fontSize: '0.68rem', color: '#94a3b8', textAlign: 'center', marginTop: '0.3rem' }}>{t('taxes_included') || 'All taxes and fees included'}</p>
              </>
            )}

            <button className="pkg-cta-btn" onClick={handleAddToCart} disabled={selected.length < 2}>
              <ShoppingCart size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 6 }} />
              {t('add_package') || 'Add Package to Cart'}
            </button>

            {selected.length === 1 && (
              <p style={{ fontSize: '0.72rem', color: '#94a3b8', textAlign: 'center', marginTop: '0.5rem' }}>
                Add 1 more tour to unlock 10% off
              </p>
            )}

            <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #f1f5f9' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 7, fontSize: '0.72rem', color: '#64748b' }}>
                <Info size={13} style={{ flexShrink: 0, marginTop: 1, color: '#94a3b8' }} />
                Discount applies at checkout. Tours can be booked on different days.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
