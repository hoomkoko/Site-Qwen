'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Heart,
  MapPin,
  Play,
  Star,
} from 'lucide-react';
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
import {
  formatLocalizedNumber,
  formatTourDuration,
  formatTourReviewSummary,
  getListingNewLabel,
} from '../tourUtils';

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
      className: 'border border-white/10 px-2.5 py-1 text-[0.6rem]',
    };
  }

  if (isSellOut) {
    return {
      label: 'Likely to sell out',
      variant: 'coral' as const,
      className: 'border-0 px-2.5 py-1 text-[0.6rem]',
    };
  }

  return null;
}

export function TourCard({ tour, formatPrice, onVideoClick }: TourCardProps) {
  const { toggleWishlist, isInWishlist } = useCart();
  const { t, lang } = useI18n();
  const [carouselIndex, setCarouselIndex] = useState(0);
  const wishlisted = isInWishlist(tour.id);

  const images = useMemo(() => {
    const uniqueImages = [
      ...new Set([tour.mainImage, ...tour.gallery, ...tour.sideImages].filter(Boolean)),
    ] as string[];

    return uniqueImages.length > 0 ? uniqueImages : ['/images/1.jpg'];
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
  const hasImageControls = images.length > 1;
  const ratingLabel =
    tour.rating > 0
      ? formatLocalizedNumber(tour.rating, lang, {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        })
      : getListingNewLabel(lang);
  const reviewSummary = formatTourReviewSummary(tour.reviewCount, lang);

  const goToPreviousImage = () => {
    setCarouselIndex((current) => (current === 0 ? images.length - 1 : current - 1));
  };

  const goToNextImage = () => {
    setCarouselIndex((current) => (current === images.length - 1 ? 0 : current + 1));
  };

  return (
    <Card className="border-border/70 bg-card/96 shadow-card group hover:border-primary/15 hover:shadow-card-hover focus-within:ring-ring h-full overflow-hidden rounded-[24px] transition-[transform,box-shadow,border-color] duration-300 focus-within:ring-2 focus-within:ring-offset-4 hover:-translate-y-1">
      <div className="border-border/60 bg-muted relative aspect-[16/11] overflow-hidden border-b">
        <Link
          href={href}
          aria-label={`View details for ${tour.title}`}
          className="block h-full focus-visible:outline-none"
        >
          <div className="relative h-full">
            {images.map((src, index) => (
              <Image
                key={src + index}
                src={src}
                alt={`${tour.title} ${index + 1}`}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                className={cn(
                  'object-cover transition-[opacity,transform] duration-500 ease-out motion-safe:group-hover:scale-[1.04] motion-reduce:transform-none motion-reduce:transition-none',
                  carouselIndex === index ? 'opacity-100' : 'opacity-0'
                )}
                loading="lazy"
              />
            ))}
            <div className="from-navy/52 via-navy/10 pointer-events-none absolute inset-0 bg-gradient-to-t to-white/5" />

            <div className="absolute top-3 left-3 z-20 flex max-w-[68%] flex-wrap gap-1.5">
              {heroBadge ? (
                <Badge variant={heroBadge.variant} className={heroBadge.className}>
                  {heroBadge.label}
                </Badge>
              ) : null}
              {tour.category?.name ? (
                <Badge variant={categoryBadgeVariant} className="px-2.5 py-1 text-[0.62rem]">
                  {tour.category.name}
                </Badge>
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
              className="size-8"
              onClick={() => onVideoClick(tour.videoUrl!)}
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
              'size-8',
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

        {hasImageControls ? (
          <>
            <div className="absolute inset-x-3 top-1/2 z-30 flex -translate-y-1/2 items-center justify-between">
              <Button
                type="button"
                aria-label={`Show previous image for ${tour.title}`}
                variant="on-dark"
                size="icon"
                pill
                className="size-10 bg-white/12 hover:bg-white/22"
                onClick={goToPreviousImage}
              >
                <ChevronLeft aria-hidden="true" />
              </Button>
              <Button
                type="button"
                aria-label={`Show next image for ${tour.title}`}
                variant="on-dark"
                size="icon"
                pill
                className="size-10 bg-white/12 hover:bg-white/22"
                onClick={goToNextImage}
              >
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>

            <div
              aria-label={`Gallery navigation for ${tour.title}`}
              className="absolute right-3 bottom-3 left-3 z-30 flex items-center justify-center gap-2"
            >
              {images.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={`Show image ${index + 1} of ${images.length} for ${tour.title}`}
                  aria-pressed={carouselIndex === index}
                  onClick={() => setCarouselIndex(index)}
                  className={cn(
                    'rounded-full border border-white/20 bg-white/55 transition-[width,background-color,opacity] duration-200 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent focus-visible:outline-none',
                    carouselIndex === index
                      ? 'h-2 w-7 bg-white opacity-100'
                      : 'size-3 bg-white/60 opacity-78 hover:bg-white/80'
                  )}
                />
              ))}
            </div>
          </>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col">
        <Link href={href} className="block focus-visible:outline-none">
          <CardHeader className="gap-2.5 p-4 pb-2.5">
            <CardTitle className="text-foreground group-hover:text-primary line-clamp-2 text-[1.18rem] leading-[1.18] tracking-[-0.025em] transition-colors duration-200">
              {tour.title}
            </CardTitle>
            <CardDescription className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[0.82rem]">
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

          <CardContent className="flex flex-col gap-3 px-4 pt-0 pb-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge
                variant="secondary"
                className="bg-sunset-light text-navy-mid rounded-full border-0 px-2.5 py-1 text-[0.82rem] font-semibold"
              >
                <Star aria-hidden="true" className="fill-sunset text-sunset size-3.5" />
                <span className="tabular-nums">{ratingLabel}</span>
              </Badge>
              <span className="text-muted-foreground text-[0.8rem]">{reviewSummary}</span>
            </div>
            {tour.description ? (
              <p className="text-muted-foreground line-clamp-2 text-sm leading-6 text-pretty">
                {tour.description}
              </p>
            ) : null}
          </CardContent>
        </Link>

        <CardFooter className="border-border/60 mt-auto items-end justify-between gap-3 border-t px-4 pt-3 pb-4">
          <div className="flex flex-col gap-1">
            <span className="text-muted-foreground text-[0.68rem] font-semibold tracking-[0.18em] uppercase">
              {t('from') || 'From'}
            </span>
            <div className="flex flex-wrap items-end gap-2">
              {hasDiscount ? (
                <span className="text-muted-foreground text-[0.78rem] font-medium line-through">
                  {formatPrice(rawPrice)}
                </span>
              ) : null}
              <span
                className={cn(
                  'text-[1.18rem] font-semibold tracking-[-0.025em] tabular-nums',
                  hasDiscount ? 'text-destructive' : 'text-foreground'
                )}
              >
                {formatPrice(displayPrice)}
              </span>
            </div>
            {hasDiscount ? (
              <span className="text-success text-[0.78rem] font-medium">
                Save {discountPercent}%
              </span>
            ) : null}
          </div>

          <Button
            asChild
            variant="ghost"
            size="sm"
            pill
            className="text-primary hover:text-primary min-h-10 px-0 text-[0.82rem] font-semibold hover:bg-transparent sm:px-3"
          >
            <Link href={href}>
              View details
              <ArrowUpRight
                aria-hidden="true"
                data-icon="inline-end"
                className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </Link>
          </Button>
        </CardFooter>
      </div>
    </Card>
  );
}
