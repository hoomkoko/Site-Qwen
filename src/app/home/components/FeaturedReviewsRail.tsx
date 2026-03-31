import Link from 'next/link';
import Image from 'next/image';
import { BadgeCheck, Star } from 'lucide-react';
import type { HomeReview } from '../types';

interface FeaturedReviewsRailProps {
  reviews: HomeReview[];
}

export function FeaturedReviewsRail({ reviews }: FeaturedReviewsRailProps) {
  if (!reviews.length) return null;

  return (
    <div className="home-reviews-grid" aria-label="Featured traveler reviews">
      {reviews.slice(0, 3).map((review) => (
        <article key={review.id} className="home-review-card">
          <div className="home-review-card__header">
            {review.image ? (
              <Image
                src={review.image}
                alt={review.userName}
                width={44}
                height={44}
                style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover' }}
              />
            ) : (
              <span className="home-review-card__avatar">{review.userName.charAt(0).toUpperCase()}</span>
            )}
            <div>
              <h4>{review.userName}</h4>
              <p>
                {new Date(review.createdAt).toLocaleDateString()}
                {review.verified ? (
                  <>
                    {' '}· <BadgeCheck size={12} style={{ verticalAlign: 'text-bottom' }} /> Verified booking
                  </>
                ) : null}
              </p>
            </div>
          </div>
          <div className="home-review-card__stars" aria-label={`${review.rating} star review`}>
            {Array.from({ length: 5 }).map((_, index) => (
              <Star key={index} size={13} fill={index < review.rating ? 'currentColor' : 'none'} />
            ))}
          </div>
          <p className="home-review-card__text">{review.comment || 'Great experience and smooth booking flow.'}</p>
          <Link href={`/tours/${review.tourSlug || review.tourId}`} className="home-review-card__tour-link">
            {review.tourTitle}
          </Link>
        </article>
      ))}
    </div>
  );
}
