'use client';

import React from 'react';
import Link from 'next/link';
import { Star, MapPin, Heart, Share2, Play, ShieldCheck, Clock3, BadgeCheck } from 'lucide-react';
import { RenderStars } from './pdpUtils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type {
  PdpIdentity,
  PdpTrust,
  PdpPricing,
  PdpMedia,
  PdpSummary,
} from '../lib/pdp-view-model';

interface TourPageHeaderProps {
  identity: PdpIdentity;
  trust: PdpTrust;
  pricing: PdpPricing;
  media: PdpMedia;
  summary: PdpSummary;
  wishlisted: boolean;
  onToggleWishlist: () => void;
  onShareClick: () => void;
  onVideoClick: () => void;
  uiText: (key: string, fallback: string) => string;
}

type HeaderTrustFact = { icon: React.ReactElement; label: string };

export function TourPageHeader({
  identity,
  trust,
  pricing,
  media,
  summary,
  wishlisted,
  onToggleWishlist,
  onShareClick,
  onVideoClick,
  uiText,
}: TourPageHeaderProps) {
  const reviewLabel =
    trust.reviewCount === 1 ? uiText('review', 'Review') : uiText('reviews_label', 'Reviews');

  const avgRating = trust.rating > 0 ? trust.rating.toFixed(1) : '0';
  const trustFacts: HeaderTrustFact[] = [
    summary.cancellationLabel
      ? { icon: <ShieldCheck size={15} />, label: summary.cancellationLabel }
      : null,
    summary.confirmationLabel
      ? { icon: <BadgeCheck size={15} />, label: summary.confirmationLabel }
      : null,
    summary.durationLabel ? { icon: <Clock3 size={15} />, label: summary.durationLabel } : null,
    summary.pickupLabel ? { icon: <MapPin size={15} />, label: summary.pickupLabel } : null,
  ].filter((item): item is HeaderTrustFact => Boolean(item));

  return (
    <>
      {/*  Breadcrumbs  */}
      <nav
        aria-label="Breadcrumb"
        className="tour-pdp-breadcrumb text-muted-foreground mb-5 flex flex-wrap items-center gap-1.5 text-xs"
      >
        <Link href="/" className="hover:text-foreground">
          {uiText('home', 'Home')}
        </Link>
        <span className="select-none">&gt;</span>
        <Link href="/tours" className="hover:text-foreground">
          {uiText('tours', 'Tours')}
        </Link>
        {identity.categoryName && (
          <>
            <span className="select-none">&gt;</span>
            <span>{identity.categoryName}</span>
          </>
        )}
        <span className="select-none">&gt;</span>
        <span className="text-foreground font-semibold">{identity.title}</span>
      </nav>

      {/*  Headline Value Block  */}
      <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="max-w-4xl">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            {trust.badges.length > 0 && (
              <Badge variant={pricing.isGroupPackage ? 'coral' : 'teal'}>
                {pricing.isGroupPackage && 'Combo: '}
                {trust.badges[0]}
              </Badge>
            )}
            {trust.likelyToSellOut ? (
              <Badge variant="sunset">{uiText('likely_to_sell_out', 'Likely to sell out')}</Badge>
            ) : null}
          </div>
          <h1 className="text-foreground m-0 text-2xl leading-tight font-black md:text-4xl">
            {identity.title}
          </h1>
          {identity.subtitle ? (
            <p className="text-muted-foreground m-0 mt-3 max-w-3xl text-base leading-7 md:text-lg md:leading-8">
              {identity.subtitle}
            </p>
          ) : null}
          <div className="text-muted-foreground mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            {trust.rating > 0 && (
              <span className="text-foreground flex items-center gap-1.5 font-semibold">
                <Star size={15} fill="var(--color-star)" stroke="none" />
                <span className="font-bold">{avgRating}</span>
                <RenderStars
                  rating={Number(avgRating)}
                  className="flex gap-0.5 text-[var(--color-star)]"
                  size={13}
                />
                <span className="text-muted-foreground font-normal">
                  ({trust.reviewCount} {reviewLabel})
                </span>
              </span>
            )}
            {identity.locationName && (
              <span className="flex items-center gap-1">
                <MapPin size={15} /> {identity.locationName}
              </span>
            )}
          </div>
          {trustFacts.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {trustFacts.slice(0, 4).map((fact) => (
                <span
                  key={fact.label}
                  className="border-border bg-card text-foreground inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold"
                >
                  <span className="text-marine">{fact.icon}</span>
                  {fact.label}
                </span>
              ))}
            </div>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2 md:justify-end">
          <Button
            variant="outline"
            size="sm"
            pill
            className={`gap-1.5 font-semibold ${wishlisted ? 'text-coral' : ''}`}
            onClick={onToggleWishlist}
          >
            <Heart size={16} fill={wishlisted ? 'currentColor' : 'none'} />{' '}
            {wishlisted ? uiText('saved', 'Saved') : uiText('save', 'Save')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            pill
            className="gap-1.5 font-semibold"
            onClick={onShareClick}
          >
            <Share2 size={16} /> {uiText('share', 'Share')}
          </Button>
          {media.videoUrl && (
            <Button
              variant="outline"
              size="sm"
              pill
              className="gap-1.5 font-semibold"
              onClick={onVideoClick}
            >
              <Play size={16} /> {uiText('watch_video', 'Watch Video')}
            </Button>
          )}
        </div>
      </div>
    </>
  );
}
