'use client';

import { useState, useCallback, useEffect } from 'react';
import { toursApi } from '@/lib/api-client';
import { useTouchSwipe } from './useTouchSwipe';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface UseTourReviewsResult {
  rawReviews: any[];
  refreshRawReviews: () => Promise<void>;
  reviewLightboxOpen: boolean;
  reviewLightboxImages: string[];
  reviewLightboxIdx: number;
  openReviewImages: (imgs: string[], idx: number) => void;
  closeReviewLightbox: () => void;
  setReviewLightboxIdx: React.Dispatch<React.SetStateAction<number>>;
  reviewSwipe: {
    onTouchStart: (e: React.TouchEvent) => void;
    onTouchEnd: (e: React.TouchEvent) => void;
  };
}

/**
 * Extracts review state, refresh logic and review-lightbox from TourDetailClient.
 */
export function useTourReviews(
  tourId: string | null,
  initialReviews: any[] | undefined
): UseTourReviewsResult {
  const [rawReviews, setRawReviews] = useState<any[]>([]);
  const [reviewLightboxOpen, setReviewLightboxOpen] = useState(false);
  const [reviewLightboxImages, setReviewLightboxImages] = useState<string[]>([]);
  const [reviewLightboxIdx, setReviewLightboxIdx] = useState(0);

  useEffect(() => {
    if (initialReviews) setRawReviews(initialReviews);
  }, [initialReviews]);

  const refreshRawReviews = useCallback(async () => {
    if (!tourId) return;
    const res = await toursApi.get(tourId);
    const fresh = res.tour || res;
    setRawReviews(fresh?.reviews || []);
  }, [tourId]);

  const openReviewImages = useCallback((imgs: string[], idx: number) => {
    setReviewLightboxImages(imgs);
    setReviewLightboxIdx(idx);
    setReviewLightboxOpen(true);
  }, []);

  const closeReviewLightbox = useCallback(() => setReviewLightboxOpen(false), []);

  const reviewSwipe = useTouchSwipe(
    () => setReviewLightboxIdx((i) => (i + 1) % (reviewLightboxImages.length || 1)),
    () =>
      setReviewLightboxIdx(
        (i) => (i - 1 + (reviewLightboxImages.length || 1)) % (reviewLightboxImages.length || 1)
      )
  );

  return {
    rawReviews,
    refreshRawReviews,
    reviewLightboxOpen,
    reviewLightboxImages,
    reviewLightboxIdx,
    openReviewImages,
    closeReviewLightbox,
    setReviewLightboxIdx,
    reviewSwipe,
  };
}
