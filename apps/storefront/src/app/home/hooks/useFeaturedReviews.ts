import { useMemo } from 'react';
import type { HomeReview } from '../types';

export function useFeaturedReviews(reviews: HomeReview[], lang: string) {
  return useMemo(() => {
    const ranked = [...reviews].sort((a, b) => {
      const aLang = a.language || '';
      const bLang = b.language || '';
      if (aLang === lang && bLang !== lang) return -1;
      if (bLang === lang && aLang !== lang) return 1;
      if (aLang === 'en' && bLang !== 'en') return -1;
      if (bLang === 'en' && aLang !== 'en') return 1;
      return 0;
    });

    return ranked.slice(0, 10);
  }, [lang, reviews]);
}
