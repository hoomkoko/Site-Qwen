'use client';

import Link from 'next/link';
import Image from 'next/image';
import { BadgeCheck, Star } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import type { HomeReview } from '../types';

interface FeaturedReviewsRailProps {
  reviews: HomeReview[];
}

export function FeaturedReviewsRail({ reviews }: FeaturedReviewsRailProps) {
  const { t } = useI18n();

  if (!reviews.length) return null;

  return (
    <div
      className="grid grid-cols-3 gap-8 max-lg:grid-cols-2 max-md:grid-cols-1"
      aria-label="Featured traveler reviews"
    >
      {reviews.slice(0, 3).map((review) => (
        <article
          key={review.id}
          className="rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur-sm"
        >
          <div className="flex items-center gap-2.5">
            {review.image ? (
              <Image
                src={review.image}
                alt={review.userName}
                width={44}
                height={44}
                className="size-11 rounded-full object-cover"
              />
            ) : (
              <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-white/10 font-sans text-[0.8rem] font-bold text-white">
                {review.userName.charAt(0).toUpperCase()}
              </span>
            )}
            <div>
              <h4 className="m-0 text-[0.95rem] text-white">{review.userName}</h4>
              <p className="mt-0.5 mb-0 text-[0.72rem] text-white/45">
                {new Date(review.createdAt).toLocaleDateString()}
                {review.verified ? (
                  <>
                    {' '}
                    · <BadgeCheck size={12} className="inline align-text-bottom" /> {t('social_verified_booking')}
                  </>
                ) : null}
              </p>
            </div>
          </div>
          <div
            className="mt-2 inline-flex gap-0.5 text-emerald-400"
            aria-label={`${review.rating} star review`}
          >
            {Array.from({ length: 5 }).map((_, index) => (
              <Star key={index} size={13} fill={index < review.rating ? 'currentColor' : 'none'} />
            ))}
          </div>
          <p className="mt-2 line-clamp-4 text-[0.88rem] text-white/75 italic">
            {review.comment || t('review_great_exp')}
          </p>
          <Link
            href={`/tours/${review.tourSlug || review.tourId}`}
            className="text-teal-light mt-2 inline-flex font-sans text-[0.8rem] no-underline"
          >
            {review.tourTitle}
          </Link>
        </article>
      ))}
    </div>
  );
}
