'use client';
import { Button } from '@/components/ui/button';
import { TourCustomerPhotosSection } from './TourCustomerPhotosSection';
import { ReviewsSummary, ReviewCard, ReviewComposer } from './ReviewComponents';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface Props {
  reviews: any[];
  reviewCount: number;
  avgRating: string | number;
  user: any;
  tourId: string | number;
  t: (key: string) => string;
  onOpenImages: (images: string[], idx: number) => void;
  onLoadMore: () => void;
  onReviewSubmitted: () => void | Promise<void>;
}

export function TourReviewsSection({
  reviews,
  reviewCount,
  avgRating,
  user,
  tourId,
  t,
  onOpenImages,
  onLoadMore,
  onReviewSubmitted,
}: Props) {
  const uiText = (key: string, fallback: string) => {
    const r = t(key);
    return !r || r === key ? fallback : r;
  };

  return (
    <section
      id="reviews"
      className="border-border border-t bg-[var(--bg-section-alt)]"
      aria-labelledby="reviews-heading"
    >
      <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6">
        {/* Section heading */}
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-muted-foreground m-0 text-xs font-bold tracking-wide uppercase">
              Guest feedback
            </p>
            <h2 id="reviews-heading" className="text-foreground m-0 text-2xl font-black">
              {uiText('customer_reviews', 'Customer reviews')}
              <span className="text-muted-foreground ml-2 text-lg font-semibold">
                ({reviewCount})
              </span>
            </h2>
          </div>
        </div>

        {reviews.length > 0 ? (
          <>
            {/* Customer photos strip */}
            <TourCustomerPhotosSection reviews={reviews} onOpen={onOpenImages} />

            {/* Summary: big number + star bars */}
            <ReviewsSummary avgRating={avgRating} count={reviews.length} reviews={reviews} t={t} />

            {/* Review cards */}
            <div className="grid gap-3">
              {reviews.map((rev: any, idx: number) => (
                <ReviewCard
                  key={rev.id || idx}
                  review={rev}
                  index={idx}
                  onOpenImages={onOpenImages}
                />
              ))}
            </div>

            {/* Load more */}
            {reviewCount > reviews.length && (
              <div className="mt-8">
                <Button
                  variant="outline"
                  size="lg"
                  className="rounded-full px-8"
                  onClick={onLoadMore}
                >
                  {uiText('show_all_reviews', `Show all ${reviewCount} reviews`).replace(
                    '{count}',
                    String(reviewCount)
                  )}
                </Button>
              </div>
            )}
          </>
        ) : (
          <p className="text-muted-foreground text-center text-sm">
            {uiText('no_reviews_yet', 'No reviews yet — be the first to share your experience!')}
          </p>
        )}

        {/* Review composer (signed-in users) */}
        {user && (
          <ReviewComposer tourId={tourId} user={user} onSubmitted={onReviewSubmitted} t={t} />
        )}
      </div>
    </section>
  );
}
