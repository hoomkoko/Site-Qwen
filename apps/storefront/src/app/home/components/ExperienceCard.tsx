'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Clock, Heart, Star } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useI18n } from '@/context/I18nContext';
import { useRecentlyViewed } from '@/stores/recentlyViewed';
import { normalizeDuration } from '../homeUtils';
import type { HomeTour } from '../types';

interface ExperienceCardProps {
  tour: HomeTour;
  formatPrice: (price: number) => string;
}

export function ExperienceCard({ tour, formatPrice }: ExperienceCardProps) {
  const { toggleWishlist, isInWishlist } = useCart();
  const { trackViewed } = useRecentlyViewed();
  const { t } = useI18n();
  const inWishlist = isInWishlist(tour.id);

  return (
    <Link
      href={`/tours/${tour.slug || tour.id}`}
      className="home-experience-card group hover:shadow-card-hover block overflow-hidden rounded-2xl border border-gray-200 bg-white text-inherit no-underline transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5"
      onClick={() =>
        trackViewed({
          id: tour.id,
          title: tour.title,
          href: `/tours/${tour.slug || tour.id}`,
          image: tour.mainImage,
          price: tour.price,
          categoryName: tour.category?.name ?? null,
          locationName: tour.location?.name ?? null,
        })
      }
    >
      <div className="home-experience-card__media relative aspect-[4/3]">
        <Image
          src={tour.mainImage || '/images/placeholder.jpg'}
          alt={tour.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 25vw"
          className="home-experience-card__image object-cover"
        />
        <button
          type="button"
          className={`home-experience-card__wishlist absolute top-2.5 right-2.5 inline-flex size-[34px] cursor-pointer items-center justify-center rounded-full border border-white/50 transition-[transform,background] duration-200 hover:scale-110 hover:bg-white ${
            inWishlist ? 'bg-red-100 text-red-700' : 'bg-white/90 text-red-700'
          }`}
          aria-label={
            inWishlist ? `Remove ${tour.title} from wishlist` : `Add ${tour.title} to wishlist`
          }
          aria-pressed={inWishlist}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            toggleWishlist(tour.id);
          }}
        >
          <Heart size={16} />
        </button>
      </div>

      <div className="home-experience-card__body p-4">
        <span className="home-experience-card__eyebrow font-sans text-[0.625rem] font-black tracking-[0.15em] text-gray-400 uppercase">
          {tour.category?.name || t('experience_label')}
        </span>
        <h3 className="home-experience-card__title mt-1.5 mb-0 line-clamp-2 text-base! leading-snug!">
          {tour.title}
        </h3>
        <p className="home-experience-card__meta mt-2 mb-0 inline-flex items-center gap-1 text-[0.8rem] text-gray-500">
          <Clock size={13} />
          {normalizeDuration(tour)}
        </p>
        <div className="home-experience-card__footer mt-2.5 flex items-center justify-between">
          <span className="home-experience-card__rating inline-flex items-center gap-1 font-sans text-[0.84rem] font-bold text-amber-700">
            <Star size={14} fill="currentColor" />
            {(tour.rating ?? 0).toFixed(1)}
            <em className="font-medium text-gray-500 not-italic">({tour.reviewCount ?? 0})</em>
          </span>
          <span className="home-experience-card__price font-sans text-[0.98rem] font-bold text-(--accent-warm)">
            {formatPrice(tour.price)}
          </span>
        </div>
      </div>
    </Link>
  );
}
