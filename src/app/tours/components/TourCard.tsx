'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Clock3, Heart, MapPin, Play, Star } from 'lucide-react';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useCart } from '@/context/CartContext';
import { useI18n } from '@/context/I18nContext';
import { cn } from '@/lib/utils';
import type { ListingTour } from '../ToursPageClient';

type TourCardProps = {
  tour: ListingTour;
  formatPrice: (price: number) => string;
  onVideoClick: (url: string) => void;
};

function getCategoryBadgeVariant(slug: string | undefined): BadgeProps['variant'] {
  if (!slug) return 'teal';
  if (slug.includes('sunset')) return 'sunset';
  if (slug.includes('dinner') || slug.includes('night')) return 'coral';
  if (slug.includes('private') || slug.includes('premium')) return 'dark';
  return 'teal';
}

function getHeroBadge(label: string | null, isSellOut: boolean) {
  if (label) {
    return {
      label,
      variant: 'dark' as const,
      className: 'border border-white/10 px-3 py-1 text-[0.64rem]',
    };
  }

  if (isSellOut) {
    return {
      label: 'Likely to sell out',
      variant: 'coral' as const,
      className: 'border-0 px-3 py-1 text-[0.64rem]',
    };
  }

  return null;
}

export function TourCard({ tour, formatPrice, onVideoClick }: TourCardProps) {
  const { toggleWishlist, isInWishlist } = useCart();
  const { t } = useI18n();
  const [carouselIndex, setCarouselIndex] = useState(0);
  const wishlisted = isInWishlist(tour.id);

  const images = useMemo(() => {
    const uniqueImages = [
      ...new Set([tour.mainImage, ...tour.gallery, ...tour.sideImages].filter(Boolean)),
    ] as string[];

    return uniqueImages.length > 0 ? uniqueImages : ['/images/1.jpg'];
  }, [tour.gallery, tour.mainImage, tour.sideImages]);

  const hasDiscount = (tour.adultDiscount ?? 0) > 0 || (tour.basePriceDiscount ?? 0) > 0;
  const rawPrice = tour.adultPrice ?? tour.price;
  const discountPercent = tour.adultDiscount ?? tour.basePriceDiscount ?? 0;
  const displayPrice = hasDiscount ? rawPrice * (1 - discountPercent / 100) : rawPrice;
  const likelyToSellOut = tour.reviewCount >= 500 && tour.rating >= 4.7;
  const durationLabel =
    tour.durationHours !== null && tour.durationHours !== undefined
      ? tour.durationHours < 1
        ? `${Math.round(tour.durationHours * 60)} minutes`
        : `${tour.durationHours} hour${tour.durationHours > 1 ? 's' : ''}`
      : tour.durationText;
  const localizedBadge = tour.badge ? t(tour.badge.toLowerCase().replace(/ /g, '_')) : null;
  const heroBadge = getHeroBadge(localizedBadge || tour.customTag, likelyToSellOut);
  const categoryBadgeVariant = getCategoryBadgeVariant(tour.category?.slug);

  return (
    <Link
      href={`/tours/${tour.slug || tour.id}`}
      className="group block h-full text-inherit no-underline focus-visible:outline-none"
    >
      <Card className="border-border/70 bg-card/96 shadow-card group-hover:border-primary/15 group-hover:shadow-card-hover group-focus-visible:ring-ring h-full overflow-hidden rounded-[28px] transition-[transform,box-shadow,border-color] duration-300 group-hover:-translate-y-1 group-focus-visible:ring-2 group-focus-visible:ring-offset-4">
        <div
          className="border-border/60 bg-muted relative aspect-[4/3] overflow-hidden border-b"
          onMouseLeave={() => setCarouselIndex(0)}
        >
          {images.map((src, index) => (
            <Image
              key={src + index}
              src={src}
              alt={`${tour.title} ${index + 1}`}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
              className={cn(
                'object-cover transition-[opacity,transform] duration-500 ease-out motion-safe:group-hover:scale-[1.04]',
                carouselIndex === index ? 'opacity-100' : 'opacity-0'
              )}
              loading="lazy"
            />
          ))}
          <div className="from-navy/52 via-navy/10 pointer-events-none absolute inset-0 bg-gradient-to-t to-white/5" />

          {images.length > 1 ? (
            <div className="absolute inset-0 z-10 flex" onClick={(event) => event.preventDefault()}>
              {images.map((_, index) => (
                <div
                  key={index}
                  className="h-full flex-1"
                  onMouseEnter={() => setCarouselIndex(index)}
                />
              ))}
            </div>
          ) : null}

          <div className="absolute top-4 left-4 z-20 flex max-w-[60%] flex-wrap gap-2">
            {heroBadge ? (
              <Badge variant={heroBadge.variant} className={heroBadge.className}>
                {heroBadge.label}
              </Badge>
            ) : null}
            {tour.category?.name ? (
              <Badge variant={categoryBadgeVariant} className="px-3 py-1 text-[0.64rem]">
                {tour.category.name}
              </Badge>
            ) : null}
          </div>

          <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
            {tour.videoUrl ? (
              <Button
                type="button"
                aria-label={`Play video preview for ${tour.title}`}
                variant="on-dark"
                size="icon-sm"
                pill
                className="size-9"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  onVideoClick(tour.videoUrl!);
                }}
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
                'size-9',
                wishlisted &&
                  'border-transparent bg-white text-rose-500 hover:bg-white hover:text-rose-500'
              )}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                void toggleWishlist(tour.id);
              }}
            >
              <Heart aria-hidden="true" className={cn(wishlisted && 'fill-current')} />
            </Button>
          </div>

          {images.length > 1 ? (
            <div className="absolute right-4 bottom-4 left-4 z-20 flex items-center justify-center gap-1.5">
              {images.map((_, index) => (
                <span
                  key={index}
                  className={cn(
                    'h-1.5 rounded-full bg-white/90 transition-[width,opacity] duration-300',
                    carouselIndex === index ? 'w-6 opacity-100' : 'w-1.5 opacity-60'
                  )}
                />
              ))}
            </div>
          ) : null}
        </div>

        <CardHeader className="gap-3 p-5 pb-3">
          <CardTitle className="text-foreground line-clamp-2 text-[1.45rem] leading-[1.15] tracking-[-0.03em]">
            {tour.title}
          </CardTitle>
          <CardDescription className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            {durationLabel ? (
              <span className="inline-flex items-center gap-2">
                <Clock3 aria-hidden="true" className="text-primary size-4" />
                <span className="tabular-nums">{durationLabel}</span>
              </span>
            ) : null}
            {tour.location?.name ? (
              <span className="inline-flex items-center gap-2">
                <MapPin aria-hidden="true" className="text-primary size-4" />
                <span>{tour.location.name}</span>
              </span>
            ) : null}
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-4 px-5 pt-0 pb-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-sunset-light text-navy-mid inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold">
              <Star aria-hidden="true" className="fill-sunset text-sunset size-4" />
              <span className="tabular-nums">
                {tour.rating > 0 ? tour.rating.toFixed(1) : 'New'}
              </span>
            </div>
            <span className="text-muted-foreground text-sm">
              {tour.reviewCount > 0
                ? `${tour.reviewCount.toLocaleString()} reviews`
                : 'Freshly added to the catalog'}
            </span>
          </div>
        </CardContent>

        <CardFooter className="border-border/60 items-end justify-between gap-4 border-t px-5 pt-4 pb-5">
          <div className="flex flex-col gap-1">
            <span className="text-muted-foreground text-[0.68rem] font-semibold tracking-[0.18em] uppercase">
              {t('from') || 'From'}
            </span>
            <div className="flex flex-wrap items-end gap-2">
              {hasDiscount ? (
                <span className="text-muted-foreground text-sm font-medium line-through">
                  {formatPrice(rawPrice)}
                </span>
              ) : null}
              <span
                className={cn(
                  'text-[1.45rem] font-semibold tracking-[-0.03em] tabular-nums',
                  hasDiscount ? 'text-destructive' : 'text-foreground'
                )}
              >
                {formatPrice(displayPrice)}
              </span>
            </div>
            {hasDiscount ? (
              <span className="text-success text-sm font-medium">Save {discountPercent}%</span>
            ) : null}
          </div>

          <span className="text-primary inline-flex items-center gap-2 text-sm font-semibold">
            View details
            <ArrowUpRight
              aria-hidden="true"
              className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </span>
        </CardFooter>
      </Card>
    </Link>
  );
}
