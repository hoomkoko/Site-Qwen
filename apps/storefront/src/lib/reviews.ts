export const REVIEW_RATING_CATEGORIES = [
  'QUALITY',
  'VALUE',
  'GUIDE',
  'MEETING_POINT',
  'ITINERARY',
  'DIFFICULTY',
] as const;

export type ReviewRatingCategory = (typeof REVIEW_RATING_CATEGORIES)[number];

export type ReviewCategoryRatingsInput = Partial<Record<ReviewRatingCategory, number>>;

export function normalizeCategoryRatings(
  overallRating: number,
  categoryRatings?: ReviewCategoryRatingsInput | null
) {
  const fallback = clampReviewScore(overallRating);

  return REVIEW_RATING_CATEGORIES.map((category) => ({
    category,
    score: clampReviewScore(categoryRatings?.[category] ?? fallback),
  }));
}

export function averageCategoryRatings(ratings: Array<{ score: number }>) {
  if (!ratings.length) return 0;
  const total = ratings.reduce((sum, rating) => sum + clampReviewScore(rating.score), 0);
  return Number((total / ratings.length).toFixed(1));
}

export function clampReviewScore(score: number) {
  const numeric = Number(score);
  if (!Number.isFinite(numeric)) return 5;
  return Math.max(1, Math.min(5, Math.round(numeric)));
}

import {
  filterExistingLocalUploadUrls,
  sanitizeUserUploadAvatar,
} from '@/lib/non-gallery-upload-assets';

export async function serializeReview<
  T extends {
    user?: { image?: string | null } | null;
    ratings?: Array<{ category: string; score: number }>;
    photos?: Array<{ url: string }>;
  },
>(review: T) {
  const sanitizedUser = review.user ? await sanitizeUserUploadAvatar(review.user) : review.user;
  const sanitizedImages = await filterExistingLocalUploadUrls(
    review.photos?.map((photo) => photo.url) ?? []
  );

  return {
    ...review,
    user: sanitizedUser,
    photos: (review.photos ?? []).filter((photo) => sanitizedImages.includes(photo.url)),
    images: sanitizedImages,
    categoryRatings: Object.fromEntries(
      (review.ratings ?? []).map((rating) => [rating.category, rating.score])
    ),
  };
}
