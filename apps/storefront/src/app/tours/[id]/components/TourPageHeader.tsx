'use client';

import React from 'react';
import Link from 'next/link';
import { Star, MapPin } from 'lucide-react';
import { RenderStars } from './pdpUtils';
import { Badge } from '@/components/ui/badge';
import type { PdpIdentity, PdpTrust, PdpPricing } from '../lib/pdp-view-model';

interface TourPageHeaderProps {
  identity: PdpIdentity;
  trust: PdpTrust;
  pricing: PdpPricing;
  actions?: React.ReactNode;
  uiText: (key: string, fallback: string) => string;
}

export function TourPageHeader({ identity, trust, pricing, actions, uiText }: TourPageHeaderProps) {
  const reviewLabel =
    trust.reviewCount === 1 ? uiText('review', 'Review') : uiText('reviews_label', 'Reviews');

  const avgRating = trust.rating > 0 ? trust.rating.toFixed(1) : '0';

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
      <div className="tour-pdp-heading-row">
        <div className="tour-pdp-heading-copy max-w-4xl">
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
        </div>
        {actions ? <div className="tour-pdp-heading-actions">{actions}</div> : null}
      </div>
    </>
  );
}
