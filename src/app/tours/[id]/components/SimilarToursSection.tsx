'use client';
import { useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Heart, Star } from 'lucide-react';
import { resolveImage } from './pdpUtils';
import { useCurrency } from '@/context/CurrencyContext';
import { useCart } from '@/context/CartContext';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface Props {
  allTours: any[];
  currentId: string | number;
  currentCategory: string;
  currentLocation: string;
  t: (key: string) => string;
}

export function SimilarToursSection({ allTours, currentId, currentCategory, currentLocation, t }: Props) {
  const { formatPrice } = useCurrency();
  const { isInWishlist, toggleWishlist } = useCart();
  const scrollRef = useRef<HTMLDivElement>(null);

  const uiText = (key: string, fallback: string) => { const r = t(key); return (!r || r === key) ? fallback : r; };

  const similar = allTours
    .filter((tour: any) => {
      if (tour.id === currentId) return false;
      const cat = tour.category?.name || (typeof tour.category === 'string' ? tour.category : '');
      const loc = tour.location?.name  || (typeof tour.location  === 'string' ? tour.location  : '');
      return cat === currentCategory || loc === currentLocation;
    })
    .slice(0, 8);

  if (!similar.length) return null;

  const scroll = (dir: 'left' | 'right') => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({ left: dir === 'left' ? -320 : 320, behavior: 'smooth' });
  };

  return (
    <div className="pdp-similar">
      <div className="pdp-similar__inner">
        {/* Header */}
        <div className="pdp-similar__header">
          <h2 className="pdp-similar__title">{uiText('you_might_also_like', 'You might also like...')}</h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" className="pdp-similar__nav-btn" onClick={() => scroll('left')} aria-label="Previous">
              <ChevronLeft size={20} />
            </button>
            <button type="button" className="pdp-similar__nav-btn" onClick={() => scroll('right')} aria-label="Next">
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

        {/* Grid (scrollable on mobile) */}
        <div ref={scrollRef} className="pdp-similar__grid">
          {similar.map((st: any) => {
            const dp = st.adultDiscount > 0
              ? (st.adultPrice || st.price) * (1 - st.adultDiscount / 100)
              : null;
            const cat = st.category?.name || (typeof st.category === 'string' ? st.category : '');
            const wishlisted = isInWishlist(st.id);
            const topRated = Number(st.rating || 0) >= 4.8;

            return (
              <Link key={st.id} href={`/tours/${st.slug || st.id}`} className="pdp-similar__card">
                {/* Image */}
                <div className="pdp-similar__card-img">
                  <Image
                    src={resolveImage(st.mainImage || st.image)}
                    alt={st.title}
                    fill
                    sizes="(max-width: 768px) 80vw, 25vw"
                    style={{ objectFit: 'cover' }}
                  />
                  {/* Top rated badge */}
                  {topRated && (
                    <span className="pdp-similar__card-badge">
                      Top rated
                    </span>
                  )}
                  {/* Wishlist heart */}
                  <button type="button"
                    className={`pdp-similar__card-heart${wishlisted ? ' pdp-similar__card-heart--active' : ''}`}
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleWishlist(st.id); }}
                    aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}>
                    <Heart size={14} fill={wishlisted ? 'currentColor' : 'none'} />
                  </button>
                </div>

                {/* Body */}
                <div className="pdp-similar__card-body">
                  {cat && (
                    <p className="pdp-similar__card-cat">{cat}</p>
                  )}
                  <h3 className="pdp-similar__card-title">{st.title}</h3>
                  {(st.durationText || st.duration) && (
                    <p className="pdp-similar__card-duration">
                      <span className="material-symbols-outlined" style={{ fontSize: '0.875rem', verticalAlign: 'middle' }}>schedule</span>
                      {' '}{st.durationText || st.duration}
                    </p>
                  )}

                  {/* Divider */}
                  <div style={{ borderTop: '1px solid #f1f5f9', margin: '0.75rem 0' }} />

                  {/* Footer: rating left, price right */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div className="pdp-similar__card-rating">
                      <Star size={12} fill="var(--color-star)" color="var(--color-star)" />
                      <span className="pdp-similar__card-rating-num">{Number(st.rating || 0).toFixed(1)}</span>
                      <span className="pdp-similar__card-rating-count">
                        ({st.reviewCount || st.reviews?.length || 0})
                      </span>
                    </div>
                    <div className="pdp-similar__card-price">
                      {dp ? (
                        <>
                          <span className="pdp-similar__card-price-old">{formatPrice(st.adultPrice || st.price)}</span>
                          <span className="pdp-similar__card-price-new">{formatPrice(dp)}</span>
                        </>
                      ) : (
                        <span className="pdp-similar__card-price-new">
                          {uiText('from', 'From')} {formatPrice(st.adultPrice || st.price || st.basePrice)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
