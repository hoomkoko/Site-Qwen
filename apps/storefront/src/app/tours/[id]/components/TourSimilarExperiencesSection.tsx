'use client';
import { useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Clock, Heart, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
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

export function TourSimilarExperiencesSection({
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

  const candidateTours = allTours.filter((tour) => String(tour.id) !== String(currentId));
  const matchedSimilar = candidateTours.filter((tour) => {
    const cat = typeof tour.category === 'string' ? tour.category : (tour.category?.name ?? '');
    const loc = typeof tour.location === 'string' ? tour.location : (tour.location?.name ?? '');
    return cat === currentCategory || loc === currentLocation;
  });
  const similar = (matchedSimilar.length > 0 ? matchedSimilar : candidateTours).slice(0, 8);

  if (!similar.length) return null;

  const scroll = (dir: 'left' | 'right') => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({ left: dir === 'left' ? -320 : 320, behavior: 'smooth' });
  };

  return (
    <section id="similar" className="border-border border-t" aria-labelledby="similar-heading">
      <div className="mx-auto max-w-[1280px] px-6 py-16 sm:px-8">
        {/* Header row */}
        <div className="mb-6 flex items-center justify-between">
          <h2 id="similar-heading" className="text-foreground text-xl font-bold">
            {uiText('you_might_also_like', 'You might also like')}
          </h2>
          <div className="flex gap-2">
            <button
              type="button"
              className="border-border text-foreground inline-flex h-9 w-9 items-center justify-center rounded-full border bg-white transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--color-primary)]/5"
              onClick={() => scroll('left')}
              aria-label="Scroll left"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="border-border text-foreground inline-flex h-9 w-9 items-center justify-center rounded-full border bg-white transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--color-primary)]/5"
              onClick={() => scroll('right')}
              aria-label="Scroll right"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* Horizontal scroll rail */}
        <div
          ref={scrollRef}
          className="grid auto-cols-[minmax(240px,280px)] grid-flow-col gap-4 overflow-x-auto pb-2 [scrollbar-width:none] md:grid-flow-row md:grid-cols-4 [&::-webkit-scrollbar]:hidden"
        >
          {similar.map((st) => {
            const discountedPrice =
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
                className="group text-inherit no-underline"
              >
                <Card className="h-full overflow-hidden rounded-2xl p-0 transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-card)]">
                  {/* Image */}
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <Image
                      src={resolveImage(st.mainImage || st.image)}
                      alt={st.title}
                      fill
                      sizes="(max-width: 768px) 80vw, 25vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    {/* Top-rated badge */}
                    {topRated && (
                      <Badge
                        variant="sunset"
                        className="pointer-events-none absolute top-2 left-2 rounded-full px-2 py-0.5 text-[0.65rem] tracking-wide uppercase shadow-sm"
                      >
                        Top rated
                      </Badge>
                    )}
                    {/* Wishlist */}
                    <button
                      type="button"
                      className={`absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/50 transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:outline-none ${
                        wishlisted ? 'bg-red-100 text-red-600' : 'bg-white/90 text-red-500'
                      }`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleWishlist(st.id);
                      }}
                      aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                    >
                      <Heart size={13} fill={wishlisted ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  {/* Body */}
                  <div className="flex flex-col gap-1.5 p-4">
                    {cat && (
                      <p className="text-muted-foreground m-0 text-[0.625rem] font-bold tracking-[0.15em] uppercase">
                        {cat}
                      </p>
                    )}
                    <h3 className="text-foreground m-0 line-clamp-2 text-sm leading-snug font-bold">
                      {st.title}
                    </h3>
                    {(st.durationText || st.duration) && (
                      <p className="text-muted-foreground m-0 flex items-center gap-1 text-xs">
                        <Clock size={13} className="shrink-0" />
                        {st.durationText || st.duration}
                      </p>
                    )}

                    <div className="border-border my-2 border-t" />

                    {/* Footer */}
                    <div className="flex items-center justify-between">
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
                        {discountedPrice ? (
                          <div className="flex flex-col items-end">
                            <span className="text-muted-foreground text-xs line-through">
                              {formatPrice(st.adultPrice || st.price || 0)}
                            </span>
                            <span className="text-sm font-bold text-[var(--color-primary)]">
                              {formatPrice(discountedPrice)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-sm font-bold text-[var(--color-primary)]">
                            {uiText('from', 'From')}{' '}
                            {formatPrice(st.adultPrice || st.price || st.basePrice || 0)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
