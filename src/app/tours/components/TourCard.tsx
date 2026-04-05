'use client';

import { useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Clock3, Heart, MapPin, Play, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCart } from '@/context/CartContext';
import { useI18n } from '@/context/I18nContext';
import { cn } from '@/lib/utils';
import type { ListingTour } from '../ToursPageClient';
import {
  formatLocalizedNumber,
  formatTourDuration,
  formatTourReviewSummary,
  getListingNewLabel,
} from '../tourUtils';

type TourCardProps = {
  tour: ListingTour;
  formatPrice: (price: number) => string;
  onVideoClick: (url: string, title: string) => void;
};

type PrimitiveBadgeVariant = 'primary' | 'coral' | 'sunset' | 'dark';

function getCategoryBadgeVariant(slug: string | undefined): PrimitiveBadgeVariant {
  if (!slug) return 'primary';
  if (slug.includes('sunset')) return 'sunset';
  if (slug.includes('dinner') || slug.includes('night')) return 'coral';
  if (slug.includes('private') || slug.includes('premium')) return 'dark';
  return 'primary';
}

function getHeroBadge(label: string | null, isSellOut: boolean) {
  if (label) {
    return {
      label,
      variant: 'dark' as const,
    };
  }

  if (isSellOut) {
    return {
      label: 'Likely to sell out',
      variant: 'coral' as const,
    };
  }

  return null;
}

export function TourCard({ tour, formatPrice, onVideoClick }: TourCardProps) {
  const { toggleWishlist, isInWishlist } = useCart();
  const { t, lang } = useI18n();
  const wishlisted = isInWishlist(tour.id);

  const heroImage = useMemo(() => {
    const uniqueImages = [
      ...new Set([tour.mainImage, ...tour.gallery, ...tour.sideImages].filter(Boolean)),
    ] as string[];

    return uniqueImages[0] || '/images/1.jpg';
  }, [tour.gallery, tour.mainImage, tour.sideImages]);

  const href = `/tours/${tour.slug || tour.id}`;
  const hasDiscount = (tour.adultDiscount ?? 0) > 0 || (tour.basePriceDiscount ?? 0) > 0;
  const rawPrice = tour.adultPrice ?? tour.price;
  const discountPercent = tour.adultDiscount ?? tour.basePriceDiscount ?? 0;
  const displayPrice = hasDiscount ? rawPrice * (1 - discountPercent / 100) : rawPrice;
  const likelyToSellOut = tour.reviewCount >= 500 && tour.rating >= 4.7;
  const durationLabel = formatTourDuration(tour.durationHours, tour.durationText, lang);
  const localizedBadge = tour.badge ? t(tour.badge.toLowerCase().replace(/ /g, '_')) : null;
  const heroBadge = getHeroBadge(localizedBadge || tour.customTag, likelyToSellOut);
  const categoryBadgeVariant = getCategoryBadgeVariant(tour.category?.slug);
  const ratingLabel =
    tour.rating > 0
      ? formatLocalizedNumber(tour.rating, lang, {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        })
      : getListingNewLabel(lang);
  const reviewSummary = formatTourReviewSummary(tour.reviewCount, lang);

  return (
    <article className="sl-card sl-card--bordered sl-listing-card group focus-within:ring-ring h-full focus-within:ring-2 focus-within:ring-offset-4">
      <div className="sl-card__image border-border/60 bg-muted relative border-b">
        <Link
          href={href}
          aria-label={`View details for ${tour.title}`}
          className="block h-full touch-manipulation focus-visible:outline-none"
        >
          <div className="relative h-full">
            <Image
              src={heroImage}
              alt={tour.title}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, (max-width: 1536px) 33vw, 25vw"
              className="object-cover"
              loading="lazy"
            />
            <div className="from-navy/52 via-navy/10 pointer-events-none absolute inset-0 bg-gradient-to-t to-white/5" />
            <span aria-hidden="true" className="sl-card__highlight-bar" />

            <div className="absolute top-3 left-3 z-20 flex max-w-[70%] flex-wrap gap-1.5">
              {heroBadge ? (
                <span
                  className={cn(
                    'sl-badge',
                    `sl-badge--${heroBadge.variant}`,
                    heroBadge.variant === 'dark' && 'border border-white/10'
                  )}
                >
                  {heroBadge.label}
                </span>
              ) : null}
              {tour.category?.name ? (
                <span className={cn('sl-badge', `sl-badge--${categoryBadgeVariant}`)}>
                  {tour.category.name}
                </span>
              ) : null}
            </div>
          </div>
        </Link>

        <div className="absolute top-3 right-3 z-30 flex items-center gap-1.5">
          {tour.videoUrl ? (
            <Button
              type="button"
              aria-label={`Play video preview for ${tour.title}`}
              variant="on-dark"
              size="icon-sm"
              pill
              className="size-8 touch-manipulation"
              onClick={() => onVideoClick(tour.videoUrl!, tour.title)}
            >
              <Play aria-hidden="true" fill="currentColor" />
            </Button>
          ) : null}

          <Button
            type="button"
            aria-label={
              wishlisted ? `Remove ${tour.title} from wishlist` : `Add ${tour.title} to wishlist`
            }
            aria-pressed={wishlisted}
            variant="on-dark"
            size="icon"
            pill
            className={cn(
              'size-8 touch-manipulation',
              wishlisted &&
                'border-transparent bg-white text-rose-500 hover:bg-white hover:text-rose-500'
            )}
            onClick={() => {
              void toggleWishlist(tour.id);
            }}
          >
            <Heart aria-hidden="true" className={cn(wishlisted && 'fill-current')} />
          </Button>
        </div>
      </div>

      <div className="sl-listing-card__body">
        <Link
          href={href}
          className="sl-listing-card__title-link sl-listing-card__content focus-visible:outline-none"
        >
          <div className="flex flex-col gap-2.5">
            <h3 className="sl-card__title line-clamp-2 text-[1.18rem] leading-[1.18]">
              {tour.title}
            </h3>
            <div className="sl-listing-card__meta">
              {durationLabel ? (
                <span className="sl-listing-card__meta-item">
                  <Clock3 aria-hidden="true" className="size-4" />
                  <span className="tabular-nums">{durationLabel}</span>
                </span>
              ) : null}
              {tour.location?.name ? (
                <span className="sl-listing-card__meta-item">
                  <MapPin aria-hidden="true" className="size-4" />
                  <span>{tour.location.name}</span>
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-2.5">
            {tour.rating > 0 ? (
              <div className="sl-rating">
                <span className="sl-rating__stars">
                  <Star aria-hidden="true" className="size-3.5 fill-current" />
                </span>
                <span className="sl-rating__score tabular-nums">{ratingLabel}</span>
                <span className="sl-rating__count">{reviewSummary}</span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="sl-badge sl-badge--sunset">{ratingLabel}</span>
                <span className="text-muted-foreground text-[0.8rem]">{reviewSummary}</span>
              </div>
            )}
            {tour.description ? (
              <p className="sl-listing-card__description line-clamp-2 text-pretty">
                {tour.description}
              </p>
            ) : null}
          </div>
        </Link>

        <div className="sl-listing-card__footer">
          <div className="sl-listing-card__price-stack">
            <span className="sl-price__from">{t('from') || 'From'}</span>
            <div className="sl-price flex-wrap gap-2">
              {hasDiscount ? (
                <span className="sl-price__original tabular-nums">{formatPrice(rawPrice)}</span>
              ) : null}
              <span
                className={cn(
                  'sl-price__amount sl-price__amount--md tabular-nums',
                  hasDiscount ? 'text-destructive' : 'text-foreground'
                )}
              >
                {formatPrice(displayPrice)}
              </span>
            </div>
            {hasDiscount ? (
              <span className="sl-listing-card__saving">Save {discountPercent}%</span>
            ) : null}
          </div>

          <Link
            href={href}
            className="sl-btn sl-btn--ghost sl-btn--pill sl-btn--sm focus-visible:ring-ring text-primary hover:text-primary inline-flex min-h-10 shrink-0 touch-manipulation px-0 text-[0.82rem] hover:bg-transparent focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none sm:px-3"
          >
            View details
            <ArrowUpRight
              aria-hidden="true"
              data-icon="inline-end"
              className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </Link>
        </div>
      </div>
    </article>
  );
}
