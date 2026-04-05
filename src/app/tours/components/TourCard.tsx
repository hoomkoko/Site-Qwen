'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Clock, Heart, MapPin, Play, Star } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useI18n } from '@/context/I18nContext';
import type { ListingTour } from '../ToursPageClient';

type TourCardProps = {
  tour: ListingTour;
  formatPrice: (price: number) => string;
  onVideoClick: (url: string) => void;
};

export function TourCard({ tour, formatPrice, onVideoClick }: TourCardProps) {
  const { toggleWishlist, isInWishlist } = useCart();
  const { t } = useI18n();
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
  const categoryColor = tour.category?.color ?? '#64748b';
  const durationLabel =
    tour.durationHours !== null && tour.durationHours !== undefined
      ? tour.durationHours < 1
        ? `${Math.round(tour.durationHours * 60)} minutes`
        : `${tour.durationHours} hour${tour.durationHours > 1 ? 's' : ''}`
      : tour.durationText;

  return (
    <Link
      href={`/tours/${tour.slug || tour.id}`}
      className="group focus-visible:ring-teal flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-inherit no-underline shadow-sm transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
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
                className="h-[5px] rounded-[3px] bg-white transition-[width,opacity] duration-200"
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
            type="button"
            aria-label={`Play video preview for ${tour.title}`}
            className="text-teal focus-visible:ring-teal absolute top-3 right-[58px] z-10 flex size-[30px] items-center justify-center rounded-full border-0 bg-white/90 shadow-[0_2px_8px_rgba(0,0,0,0.15)] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onVideoClick(tour.videoUrl!);
            }}
          >
            <Play size={13} fill="currentColor" style={{ marginLeft: 2 }} aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          aria-label={
            wishlisted ? `Remove ${tour.title} from wishlist` : `Add ${tour.title} to wishlist`
          }
          aria-pressed={wishlisted}
          className={`focus-visible:ring-teal absolute top-3 right-3 z-10 flex size-9 items-center justify-center rounded-full border border-white/40 bg-white/90 text-slate-600 shadow transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none ${wishlisted ? 'text-rose-500' : 'hover:text-rose-500'}`}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void toggleWishlist(tour.id);
          }}
        >
          <Heart size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-col px-1 pt-3 pb-1">
        {tour.category?.name && (
          <div className="mb-1 flex items-center gap-1.5">
            <span
              className="inline-block h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ background: categoryColor }}
            />
            <span
              className="text-[0.68rem] font-bold tracking-[0.07em] uppercase"
              style={{ color: categoryColor }}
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
              <Clock size={13} aria-hidden="true" />
              {durationLabel}
            </span>
          )}
          {durationLabel && tour.location?.name && <span className="text-gray-300">|</span>}
          {tour.location?.name && (
            <span className="flex items-center gap-[3px]">
              <MapPin size={13} aria-hidden="true" />
              {tour.location.name}
            </span>
          )}
        </p>

        <div className="mt-1 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <Star size={14} aria-hidden="true" className="fill-sunset text-sunset shrink-0" />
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
