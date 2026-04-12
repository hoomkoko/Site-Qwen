import { useState } from 'react';

export interface UseReviewLightboxResult {
  reviewLightboxOpen: boolean;
  reviewLightboxImages: string[];
  reviewLightboxIdx: number;
  openReviewLightbox: (images: string[], idx: number) => void;
  closeReviewLightbox: () => void;
  setReviewLightboxIdx: React.Dispatch<React.SetStateAction<number>>;
}

import React from 'react';

export function useReviewLightbox(): UseReviewLightboxResult {
  const [reviewLightboxOpen, setReviewLightboxOpen] = useState(false);
  const [reviewLightboxImages, setReviewLightboxImages] = useState<string[]>([]);
  const [reviewLightboxIdx, setReviewLightboxIdx] = useState(0);

  const openReviewLightbox = (images: string[], idx: number) => {
    setReviewLightboxImages(images);
    setReviewLightboxIdx(idx);
    setReviewLightboxOpen(true);
  };

  const closeReviewLightbox = () => setReviewLightboxOpen(false);

  return {
    reviewLightboxOpen,
    reviewLightboxImages,
    reviewLightboxIdx,
    openReviewLightbox,
    closeReviewLightbox,
    setReviewLightboxIdx,
  };
}
