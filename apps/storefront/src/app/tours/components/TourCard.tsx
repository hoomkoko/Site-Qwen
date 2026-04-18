'use client';

import { useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowUpRight,
  CarFront,
  Clock3,
  Heart,
  MapPin,
  Play,
  Sparkles,
  Star,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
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
import { BADGE_LABELS } from '../badgeConstants';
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
  imagePriority?: boolean;
  selectedCategories?: string[];
  viewMode?: 'grid' | 'list';
};

type TourBadgeVariant = 'teal' | 'coral' | 'sunset' | 'dark';

type TourBadgeProps = {
  label: string;
  variant: TourBadgeVariant;
};

type Translator = (key: string) => string;

type MetaFact = {
  label: string;
  icon: LucideIcon;
};

function TourBadge({ label, variant }: TourBadgeProps) {
  return (
    <Badge
      variant={variant}
      className={cn(
        'pointer-events-none rounded-full px-1.5 py-px text-[0.58rem] tracking-[0.08em] uppercase shadow-sm',
        variant === 'dark' && 'bg-navy/80 border-white/10 text-white'
      )}
    >
      {label}
    </Badge>
  );
}

function getCategoryBadgeVariant(slug: string | undefined): TourBadgeVariant {
  if (!slug) return 'teal';
  if (slug.includes('sunset')) return 'sunset';
  if (slug.includes('dinner') || slug.includes('night')) return 'coral';
  if (slug.includes('private') || slug.includes('premium')) return 'dark';
  return 'teal';
}

function translateWithFallback(t: Translator, key: string, fallback: string) {
  const translated = t(key);
  return translated === key ? fallback : translated;
}

function normalizeCopy(value: string | null | undefined) {
  if (!value) return null;

  const normalized = value
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.!?]+$/, '');
  return normalized.length > 0 ? normalized : null;
}

function truncateCopy(value: string, maxLength = 92) {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength - 1).trimEnd()}...`;
}

function getDescriptionExcerpt(description: string | null) {
  const normalized = normalizeCopy(description);
  if (!normalized) return null;

  const sentenceMatch = normalized.match(/^.*?[.!?](?:\s|$)/);
  const firstSentence = sentenceMatch ? sentenceMatch[0].trim() : normalized;
  return truncateCopy(firstSentence);
}

function getTranslatedBadgeLabel(t: Translator, label: string | null) {
  if (!label) return null;
  return translateWithFallback(t, label.toLowerCase().replace(/\s+/g, '_'), label);
}

function getMerchandisingBadgeVariant(label: string): TourBadgeVariant {
  const normalized = label.toLowerCase();

  if (normalized.includes('premium') || normalized.includes('vip')) return 'dark';
  if (normalized.includes('popular') || normalized.includes('seller') || normalized.includes('top'))
    return 'sunset';
  if (normalized.includes('daily') || normalized.includes('inclusive')) return 'teal';

  return 'dark';
}

function getMeetingFact(tour: ListingTour, t: Translator): MetaFact | null {
  const meetingType = tour.meetingInfo?.meetingType?.toUpperCase() ?? null;
  const hasPickupDetails = Boolean(normalizeCopy(tour.meetingInfo?.pickupDetails ?? null));

  if (meetingType === 'PICKUP_ONLY') {
    return {
      label: translateWithFallback(t, 'pickup_available', BADGE_LABELS.facts.pickupAvailable),
      icon: CarFront,
    };
  }

  if (meetingType === 'MEET_OR_PICKUP') {
    return {
      label: translateWithFallback(t, 'meet_up_or_pickup', BADGE_LABELS.facts.meetUpOrPickup),
      icon: CarFront,
    };
  }

  if (meetingType === 'MEETING_POINT') {
    return {
      label: translateWithFallback(
        t,
        'meet_at_starting_point',
        BADGE_LABELS.facts.meetAtStartingPoint
      ),
      icon: MapPin,
    };
  }

  if (meetingType === 'PRIVATE_TRANSFER') {
    return {
      label: translateWithFallback(t, 'private_transfer', BADGE_LABELS.facts.privateTransfer),
      icon: CarFront,
    };
  }

  if (hasPickupDetails) {
    return {
      label: translateWithFallback(t, 'pickup_available', BADGE_LABELS.facts.pickupAvailable),
      icon: CarFront,
    };
  }

  if (tour.isGroupPackage || tour.category?.slug?.includes('private')) {
    return {
      label: translateWithFallback(t, 'private_group', BADGE_LABELS.facts.privateGroup),
      icon: Users,
    };
  }

  return null;
}

function getPrimaryHighlight(tour: ListingTour, meetingFactLabel: string | null) {
  const normalizedMeetingFact = normalizeCopy(meetingFactLabel)?.toLowerCase() ?? null;
  const candidates = [tour.subtitle, ...tour.highlights, getDescriptionExcerpt(tour.description)];

  for (const candidate of candidates) {
    const normalized = normalizeCopy(candidate);
    if (!normalized) continue;
    if (normalizedMeetingFact && normalized.toLowerCase() === normalizedMeetingFact) continue;
    return truncateCopy(normalized);
  }

  return null;
}

function getUrgencyBadgeLabel(likelyToSellOut: boolean, t: Translator) {
  return likelyToSellOut
    ? translateWithFallback(t, 'likely_to_sell_out', BADGE_LABELS.urgency.likelyToSellOut)
    : null;
}

function getTrustLabel(tour: ListingTour, t: Translator) {
  if (tour.rating >= 4.8 && tour.reviewCount >= 150) {
    return translateWithFallback(t, 'top_rated', BADGE_LABELS.trust.topRated);
  }

  return null;
}

function getTopBadges({
  urgencyLabel,
  merchandisingLabel,
  categoryName,
  categoryVariant,
}: {
  urgencyLabel: string | null;
  merchandisingLabel: string | null;
  categoryName: string | null;
  categoryVariant: TourBadgeVariant;
}) {
  const badges: Array<{ label: string; variant: TourBadgeVariant }> = [];
  const seen = new Set<string>();

  const pushBadge = (label: string | null, variant: TourBadgeVariant) => {
    const normalized = label?.toLowerCase().trim();
    if (!normalized || seen.has(normalized)) return;

    seen.add(normalized);
    badges.push({ label: label!, variant });
  };

  pushBadge(urgencyLabel, 'coral');
  pushBadge(
    merchandisingLabel,
    merchandisingLabel ? getMerchandisingBadgeVariant(merchandisingLabel) : 'dark'
  );
  pushBadge(categoryName, categoryVariant);

  return badges.slice(0, 2);
}

function getTrustBadgeVariant(label: string | null): 'secondary' | 'outline' {
  if (!label) return 'outline';
  return label.toLowerCase().includes('new') ? 'outline' : 'secondary';
}

function computeCardQuality(tour: ListingTour): number {
  let score = 0;
  if (tour.mainImage) score += 3;
  if ((tour.adultPrice ?? tour.price) > 0) score += 2;
  if (tour.durationHours != null && tour.durationHours > 0) score += 1;
  if (tour.highlights.length > 0) score += 1;
  if (tour.rating > 0 && tour.reviewCount > 0) score += 2;
  if (tour.subtitle || tour.description) score += 1;
  if (tour.title.length >= 15) score += 1;
  return score;
}

const CARD_QUALITY_THRESHOLD = 6;

export function TourCard({
  tour,
  formatPrice,
  onVideoClick,
  imagePriority = false,
  selectedCategories = [],
  viewMode = 'grid',
}: TourCardProps) {
  const isList = viewMode === 'list';
  const { toggleWishlist, isInWishlist } = useCart();
  const { t, lang } = useI18n();
  const wishlisted = isInWishlist(tour.id);

  const heroImage = useMemo(() => {
    const uniqueImages = [
      ...new Set([tour.mainImage, ...tour.gallery, ...tour.sideImages].filter(Boolean)),
    ] as string[];

    return uniqueImages[0] || '/images/placeholder.jpg';
  }, [tour.gallery, tour.mainImage, tour.sideImages]);

  const href = `/tours/${tour.slug || tour.id}`;
  const rawPrice = tour.adultPrice ?? tour.price;
  const discountPercent = tour.adultDiscount ?? tour.basePriceDiscount ?? 0;
  const hasDiscount = discountPercent > 0;
  const displayPrice = hasDiscount ? rawPrice * (1 - discountPercent / 100) : rawPrice;
  const likelyToSellOut = tour.reviewCount >= 1000 && tour.rating >= 4.7;
  const durationLabel = formatTourDuration(tour.durationHours, tour.durationText, lang);
  const merchandisingLabel =
    normalizeCopy(tour.customTag) ?? getTranslatedBadgeLabel(t, normalizeCopy(tour.badge));
  const urgencyLabel = getUrgencyBadgeLabel(likelyToSellOut, t);
  const categoryBadgeVariant = getCategoryBadgeVariant(tour.category?.slug);
  const skipCategoryBadge = selectedCategories.includes(tour.category?.slug ?? '');
  const imageBadges = getTopBadges({
    urgencyLabel,
    merchandisingLabel,
    categoryName: skipCategoryBadge ? null : (tour.category?.name ?? null),
    categoryVariant: categoryBadgeVariant,
  });
  const trustLabel = getTrustLabel(tour, t);
  const meetingFact = getMeetingFact(tour, t);
  const metaFacts = [
    durationLabel ? { label: durationLabel, icon: Clock3 } : null,
    meetingFact,
  ].filter(Boolean) as MetaFact[];
  const highlightLine = getPrimaryHighlight(tour, meetingFact?.label ?? null);

  const cardQuality = computeCardQuality(tour);
  const isWeakContent = cardQuality < CARD_QUALITY_THRESHOLD;
  const effectiveBadges = isWeakContent ? imageBadges.slice(0, 1) : imageBadges;
  const effectiveHighlight = isWeakContent ? null : highlightLine;
  const effectiveTrustLabel = isWeakContent ? null : trustLabel;

  const ratingLabel =
    tour.rating > 0
      ? formatLocalizedNumber(tour.rating, lang, {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        })
      : getListingNewLabel(lang);
  const reviewSummary = formatTourReviewSummary(tour.reviewCount, lang);
  const fromLabel = translateWithFallback(t, 'from', 'From');
  const saveLabel = translateWithFallback(t, 'save', 'Save');
  const ctaLabel = translateWithFallback(t, 'check', 'Check');

  return (
    <Card
      role="article"
      className={cn(
        'tour-listing-card sl-card sl-card--bordered sl-listing-card group focus-within:ring-ring overflow-hidden shadow-none focus-within:ring-2 focus-within:ring-offset-4',
        isList ? 'tour-listing-card--list' : 'h-full'
      )}
    >
      <div
        className={cn(
          'tour-listing-card__media sl-card__image bg-muted border-border/60 relative',
          isList ? 'border-r' : 'border-b'
        )}
      >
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
              priority={imagePriority}
              sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, (max-width: 1536px) 33vw, 25vw"
              className="sl-listing-card__media object-cover"
              loading={imagePriority ? undefined : 'lazy'}
            />
            <div className="from-navy/36 via-navy/8 pointer-events-none absolute inset-0 bg-gradient-to-t to-transparent" />
            <span aria-hidden="true" className="sl-card__highlight-bar" />

            <div className="absolute top-2 left-2 z-20 flex max-w-[72%] flex-wrap gap-0.5">
              {effectiveBadges.map((badge) => (
                <TourBadge key={badge.label} label={badge.label} variant={badge.variant} />
              ))}
            </div>
          </div>
        </Link>

        <div className="absolute top-2 right-2 z-30 flex items-center gap-0.5">
          {tour.videoUrl ? (
            <Button
              type="button"
              aria-label={`Play video preview for ${tour.title}`}
              variant="on-dark"
              size="icon-sm"
              pill
              className="size-6 touch-manipulation"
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
              'size-6 touch-manipulation',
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

      <div className="tour-listing-card__body sl-listing-card__body">
        <Link
          href={href}
          className="sl-listing-card__title-link sl-listing-card__content focus-visible:outline-none"
        >
          <CardHeader className="p-0">
            <div className="flex flex-col gap-0.5">
              <CardTitle className="tour-listing-card__title sl-card__title sl-listing-card__title line-clamp-2 text-[0.72rem] leading-tight">
                {tour.title}
              </CardTitle>

              <div className="flex flex-wrap items-center gap-0.5">
                {tour.rating > 0 ? (
                  <div className="sl-rating gap-0.5 text-[0.72rem]">
                    <span className="sl-rating__stars">
                      <Star aria-hidden="true" className="size-2.5 fill-current" />
                    </span>
                    <span className="sl-rating__score tabular-nums">{ratingLabel}</span>
                    <span className="sl-rating__count">({reviewSummary})</span>
                  </div>
                ) : (
                  <span className="text-muted-foreground text-[0.72rem]">{reviewSummary}</span>
                )}

                {effectiveTrustLabel ? (
                  <Badge
                    variant={getTrustBadgeVariant(effectiveTrustLabel)}
                    className="border-border/70 bg-background/80 text-foreground/80 px-1.5 py-px text-[0.6rem] font-medium shadow-none"
                  >
                    {effectiveTrustLabel}
                  </Badge>
                ) : null}
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex min-w-0 flex-1 flex-col gap-1 p-0">
            {metaFacts.length > 0 ? (
              <div className="tour-listing-card__meta sl-listing-card__meta">
                {metaFacts.map(({ label, icon: Icon }) => (
                  <span key={label} className="sl-listing-card__meta-item">
                    <Icon aria-hidden="true" className="size-3" />
                    <span>{label}</span>
                  </span>
                ))}
              </div>
            ) : null}

            {effectiveHighlight ? (
              <CardDescription className="sl-listing-card__description text-foreground/85 flex items-start gap-0.5 text-[0.7rem] leading-[1.4]">
                <Sparkles aria-hidden="true" className="text-primary mt-px size-2.5 shrink-0" />
                <span className={cn(isList ? 'line-clamp-2' : 'line-clamp-1', 'text-pretty')}>
                  {effectiveHighlight}
                </span>
              </CardDescription>
            ) : null}
          </CardContent>
        </Link>

        <CardFooter className="sl-listing-card__footer">
          <div className="tour-listing-card__price sl-listing-card__price-stack">
            <span className="sl-price__from">{fromLabel}</span>
            <div className="flex items-center gap-1.5">
              <div className="sl-price flex-wrap gap-1">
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
                <Badge
                  variant="success"
                  className="shrink-0 px-1.5 py-px text-[0.58rem] shadow-none"
                >
                  {saveLabel} {discountPercent}%
                </Badge>
              ) : null}
            </div>
          </div>

          <Button
            asChild
            variant="ghost"
            pill
            className="text-primary hover:text-primary ml-auto min-h-5 shrink-0 touch-manipulation px-0 text-[0.75rem] font-semibold hover:bg-transparent"
          >
            <Link href={href}>
              {ctaLabel}
              <ArrowUpRight
                aria-hidden="true"
                data-icon="inline-end"
                className="sl-listing-card__cta-icon size-3"
              />
            </Link>
          </Button>
        </CardFooter>
      </div>
    </Card>
  );
}
