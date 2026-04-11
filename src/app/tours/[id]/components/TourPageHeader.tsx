'use client';

import React from 'react';
import Link from 'next/link';
import { Star, MapPin, Clock, Heart, Share2, Play } from 'lucide-react';
import { RenderStars } from './pdpUtils';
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

export function TourPageHeader({
  identity,
  trust,
  pricing,
  media,
  wishlisted,
  onToggleWishlist,
  onShareClick,
  onVideoClick,
  uiText,
}: TourPageHeaderProps) {
  const reviewLabel =
    trust.reviewCount === 1 ? uiText('review', 'Review') : uiText('reviews_label', 'Reviews');

  const avgRating = trust.rating > 0 ? trust.rating.toFixed(1) : '0';

  return (
    <>
      {/*  Breadcrumbs  */}
      <nav className="text-muted-foreground mb-4 flex flex-wrap items-center gap-1 text-sm">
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
      <div className="mb-4">
        <div>
          {trust.badges.length > 0 && (
            <span
              className={`mb-3 inline-block rounded-full px-3 py-1 text-xs font-bold tracking-wide uppercase ${pricing.isGroupPackage ? 'bg-coral/10 text-coral' : 'bg-teal/10 text-teal'}`}
            >
              {pricing.isGroupPackage && 'Combo: '}
              {trust.badges[0]}
            </span>
          )}
          <h1 className="text-foreground mb-2 text-2xl leading-tight font-black md:text-3xl">
            {identity.title}
          </h1>
          {identity.subtitle && (
            <p className="text-muted-foreground mb-3 text-base">{identity.subtitle}</p>
          )}
          <div className="text-muted-foreground mb-3 flex flex-wrap items-center gap-3 text-sm">
            {trust.rating > 0 && (
              <span className="text-foreground flex items-center gap-1.5 font-semibold">
                <Star size={15} fill="var(--color-star)" stroke="none" />
                <span className="font-bold">{avgRating}</span>
                <RenderStars
                  rating={Number(avgRating)}
                  className="flex gap-0.5 text-amber-400"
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
            {/* Duration from summary is shown in quick facts, but also here for top-fold info */}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              className={`border-border hover:bg-muted inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors ${wishlisted ? 'text-coral' : 'text-muted-foreground'}`}
              onClick={onToggleWishlist}
            >
              <Heart size={16} fill={wishlisted ? 'currentColor' : 'none'} />{' '}
              {wishlisted ? uiText('saved', 'Saved') : uiText('save', 'Save')}
            </button>
            <button
              className="border-border text-muted-foreground hover:bg-muted inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors"
              onClick={onShareClick}
            >
              <Share2 size={16} /> {uiText('share', 'Share')}
            </button>
            {media.videoUrl && (
              <button
                className="border-border text-muted-foreground hover:bg-muted inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors"
                onClick={onVideoClick}
              >
                <Play size={16} /> {uiText('watch_video', 'Video')}
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
