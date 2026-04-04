'use client';
import { useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Heart, Star } from 'lucide-react';
import { resolveImage } from './pdpUtils';
import { useCurrency } from '@/context/CurrencyContext';
import { useCart } from '@/context/CartContext';

import type { ApiTour } from '@/lib/api-client';

interface Props {
  allTours: ApiTour[];
  currentId: string | number;
  currentCategory: string;
  currentLocation: string;
  t: (key: string) => string;
}

export function SimilarToursSection({
  allTours,
  currentId,
  currentCategory,
  currentLocation,
  t,
}: Props) {
  const { formatPrice } = useCurrency();
  const { isInWishlist, toggleWishlist } = useCart();
  const scrollRef = useRef<HTMLDivElement>(null);

  const uiText = (key: string, fallback: string) => {
    const r = t(key);
    return !r || r === key ? fallback : r;
  };

  const similar = allTours
    .filter((tour) => {
      if (tour.id === currentId) return false;
      const cat = typeof tour.category === 'string' ? tour.category : (tour.category?.name ?? '');
      const loc = typeof tour.location === 'string' ? tour.location : (tour.location?.name ?? '');
      return cat === currentCategory || loc === currentLocation;
    })
    .slice(0, 8);

  if (!similar.length) return null;

  const scroll = (dir: 'left' | 'right') => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({ left: dir === 'left' ? -320 : 320, behavior: 'smooth' });
  };

  return (
    <div className="border-border bg-muted/30 border-t py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-foreground text-xl font-bold">
            {uiText('you_might_also_like', 'You might also like...')}
          </h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              className="border-border text-foreground hover:border-marine hover:bg-marine/5 inline-flex h-9 w-9 items-center justify-center rounded-full border bg-white transition-colors"
              onClick={() => scroll('left')}
              aria-label="Previous"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              className="border-border text-foreground hover:border-marine hover:bg-marine/5 inline-flex h-9 w-9 items-center justify-center rounded-full border bg-white transition-colors"
              onClick={() => scroll('right')}
              aria-label="Next"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

        {/* Grid (scrollable on mobile) */}
        <div
          ref={scrollRef}
          className="scrollbar-none grid auto-cols-[minmax(250px,300px)] grid-flow-col gap-4 overflow-x-auto md:grid-flow-row md:grid-cols-4"
        >
          {similar.map((st) => {
            const dp =
              (st.adultDiscount ?? 0) > 0
                ? (st.adultPrice || st.price || 0) * (1 - (st.adultDiscount ?? 0) / 100)
                : null;
            const cat = typeof st.category === 'string' ? st.category : (st.category?.name ?? '');
            const wishlisted = isInWishlist(st.id);
            const topRated = Number(st.rating || 0) >= 4.8;

            return (
              <Link
                key={st.id}
                href={`/tours/${st.slug || st.id}`}
                className="group border-border overflow-hidden rounded-2xl border bg-white text-inherit no-underline transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                {/* Image */}
                <div className="relative aspect-[4/3] overflow-hidden">
                  <Image
                    src={resolveImage(st.mainImage || st.image)}
                    alt={st.title}
                    fill
                    sizes="(max-width: 768px) 80vw, 25vw"
                    style={{ objectFit: 'cover' }}
                  />
                  {/* Top rated badge */}
                  {topRated && (
                    <span className="bg-marine absolute top-2 left-2 rounded-full px-2.5 py-0.5 text-[0.68rem] font-bold text-white">
                      Top rated
                    </span>
                  )}
                  {/* Wishlist heart */}
                  <button
                    type="button"
                    className={`absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/50 transition-transform hover:scale-110 ${wishlisted ? 'bg-red-100 text-red-700' : 'bg-white/90 text-red-700'}`}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleWishlist(st.id);
                    }}
                    aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                  >
                    <Heart size={14} fill={wishlisted ? 'currentColor' : 'none'} />
                  </button>
                </div>

                {/* Body */}
                <div className="p-4">
                  {cat && (
                    <p className="text-muted-foreground m-0 text-[0.625rem] font-bold tracking-[0.15em] uppercase">
                      {cat}
                    </p>
                  )}
                  <h3 className="text-foreground m-0 mt-1 line-clamp-2 text-sm leading-snug font-bold">
                    {st.title}
                  </h3>
                  {(st.durationText || st.duration) && (
                    <p className="text-muted-foreground mt-1 flex items-center gap-1 text-xs">
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: '0.875rem', verticalAlign: 'middle' }}
                      >
                        schedule
                      </span>{' '}
                      {st.durationText || st.duration}
                    </p>
                  )}

                  {/* Divider */}
                  <div className="border-border my-3 border-t" />

                  {/* Footer: rating left, price right */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div className="flex items-center gap-1 text-sm">
                      <Star size={12} fill="var(--color-star)" color="var(--color-star)" />
                      <span className="text-foreground font-bold">
                        {Number(st.rating || 0).toFixed(1)}
                      </span>
                      <span className="text-muted-foreground text-xs">
                        ({st.reviewCount || st.reviews?.length || 0})
                      </span>
                    </div>
                    <div className="text-right">
                      {dp ? (
                        <>
                          <span className="text-muted-foreground mr-1 text-xs line-through">
                            {formatPrice(st.adultPrice || st.price || 0)}
                          </span>
                          <span className="text-marine font-bold">{formatPrice(dp)}</span>
                        </>
                      ) : (
                        <span className="text-marine font-bold">
                          {uiText('from', 'From')}{' '}
                          {formatPrice(st.adultPrice || st.price || st.basePrice || 0)}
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
