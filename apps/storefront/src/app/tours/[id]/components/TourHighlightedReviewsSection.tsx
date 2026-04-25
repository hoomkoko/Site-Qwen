'use client';

import React from 'react';
import { ChevronRight } from 'lucide-react';
import { RenderStars } from './pdpUtils';
import { PDP_CONTENT_TEXT } from './pdpTypography';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface TourHighlightedReviewsSectionProps {
  reviews: any[];
  reviewCount: number;
  avgRating: string | number;
  uiText: (key: string, fallback: string) => string;
}

export function TourHighlightedReviewsSection({
  reviews,
  reviewCount,
  avgRating,
  uiText,
}: TourHighlightedReviewsSectionProps) {
  if (!reviews.length) return null;

  const highlights = reviews.filter((review) => review?.content || review?.text).slice(0, 2);

  if (!highlights.length) return null;

  return (
    <section className="tour-pdp-section gyg-highlighted-reviews py-6">
      <div className="grid gap-4 md:grid-cols-[150px_minmax(0,1fr)] md:gap-9 lg:grid-cols-[160px_minmax(0,1fr)]">
        <div>
          <h2 className="text-foreground m-0 text-lg leading-tight font-black">
            {uiText('highlighted_reviews', 'Highlighted reviews from other travelers')}
          </h2>
          <p className={`m-0 mt-2 ${PDP_CONTENT_TEXT}`}>
            {Number(avgRating).toFixed(1)} / 5 from {reviewCount} reviews
          </p>
        </div>
        <div className="min-w-0">
          <div className="grid gap-3 sm:grid-cols-2">
            {highlights.map((review, index) => (
              <HighlightedReviewCard key={review.id || index} review={review} index={index} />
            ))}
          </div>
          <a
            href="#reviews"
            className="text-marine mt-3 inline-flex items-center gap-1 text-sm font-bold hover:underline"
          >
            {uiText('see_more_reviews', 'See more reviews')}
            <ChevronRight size={15} />
          </a>
        </div>
      </div>
    </section>
  );
}

function HighlightedReviewCard({ review, index }: { review: any; index: number }) {
  const name = review.user?.name || review.userName || 'Traveler';
  const country = review.user?.country || review.country || '';
  const date = review.createdAt
    ? new Date(review.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
      })
    : review.date || '';
  const subLabel = [country, date].filter(Boolean).join(' - ');
  const initials = name.slice(0, 1).toUpperCase();
  const palette = [
    ['#ffedd5', '#c2410c'],
    ['#dbeafe', '#1d4ed8'],
  ][index % 2];

  return (
    <article className="rounded-xl bg-[var(--bg-section-alt)] p-4">
      <div className="mb-3 flex items-center gap-3">
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black"
          style={{ backgroundColor: palette[0], color: palette[1] }}
        >
          {initials}
        </span>
        <div className="min-w-0">
          <div className="text-foreground truncate text-sm font-black">{name}</div>
          {subLabel ? <div className="text-muted-foreground text-xs">{subLabel}</div> : null}
        </div>
      </div>
      <RenderStars
        rating={Number(review.overallRating || 0)}
        className="mb-2 flex gap-0.5 text-[var(--color-star)]"
        size={13}
      />
      <p className={`m-0 line-clamp-4 ${PDP_CONTENT_TEXT}`}>{review.content || review.text}</p>
    </article>
  );
}
