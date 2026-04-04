import type { HomeReview } from '../types';
import { FeaturedReviewsRail } from './FeaturedReviewsRail';
import { Star } from 'lucide-react';

interface SocialProofSectionProps {
  avgRating: number;
  reviewsTotal: number;
  experiencesTotal: number;
  reviews: HomeReview[];
}

export function SocialProofSection({
  avgRating,
  reviewsTotal,
  experiencesTotal,
  reviews,
}: SocialProofSectionProps) {
  return (
    <section
      className="bg-[var(--sl-navy)] pt-10 pb-(--section-py-lg) text-white"
      aria-label="Loved by travelers"
    >
      <div className="container px-8 max-[480px]:px-4 max-md:px-5">
        {/* Stats bar */}
        <div className="mb-10 grid grid-cols-3 gap-4 rounded-2xl border border-white/10 bg-white/5 p-6 text-center max-sm:grid-cols-1 max-sm:gap-2">
          <div>
            <p className="m-0 text-[2rem] leading-none font-bold text-white">
              {avgRating.toFixed(1)}
              <span className="ml-1 text-[var(--sl-sunset)]">★</span>
            </p>
            <p className="mt-1 mb-0 text-[0.78rem] tracking-wide text-white/60 uppercase">
              Average Rating
            </p>
          </div>
          <div>
            <p className="m-0 text-[2rem] leading-none font-bold text-white">
              {reviewsTotal.toLocaleString()}+
            </p>
            <p className="mt-1 mb-0 text-[0.78rem] tracking-wide text-white/60 uppercase">
              Verified Reviews
            </p>
          </div>
          <div>
            <p className="m-0 text-[2rem] leading-none font-bold text-white">
              {experiencesTotal > 0 ? `${experiencesTotal}+` : '50+'}
            </p>
            <p className="mt-1 mb-0 text-[0.78rem] tracking-wide text-white/60 uppercase">
              Experiences
            </p>
          </div>
        </div>

        {/* Heading */}
        <div className="mb-10 text-center">
          <div className="mb-3 inline-flex gap-0.5 text-[var(--sl-sunset)]" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((i) => (
              <Star key={i} size={18} fill="currentColor" />
            ))}
          </div>
          <h2 className="heading-serif mt-0 text-[clamp(1.6rem,3vw,2.5rem)] text-white">
            Loved by Travelers Worldwide
          </h2>
          <p className="mx-auto mt-2 mb-0 max-w-[48ch] text-[0.92rem] text-white/60">
            Real reviews from guests who sailed, explored, and fell in love with Istanbul.
          </p>
        </div>

        <FeaturedReviewsRail reviews={reviews} />
      </div>
    </section>
  );
}
