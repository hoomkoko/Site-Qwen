import { useMemo } from 'react';
import type {
  HomeCategory,
  HomeCuratedCollection,
  HomeDestination,
  HomePageData,
  HomePost,
  HomeTour,
} from '../types';
import { averageRating, totalReviewCount } from '../homeUtils';

interface HomepageDerivedData {
  heroImages: string[];
  destinations: HomeDestination[];
  categories: HomeCategory[];
  posts: HomePost[];
  tours: HomeTour[];
  curatedCollections: HomeCuratedCollection[];
  topTours: HomeTour[];
  bestSellerTours: HomeTour[];
  socialStats: {
    avgRating: number;
    reviewsTotal: number;
    experiencesTotal: number;
  };
}

export function useHomepageData(data: HomePageData): HomepageDerivedData {
  return useMemo(() => {
    const tours = data.tours || [];
    const topTours = [...tours]
      .sort((a, b) => {
        if (b.rating !== a.rating) return b.rating - a.rating;
        return (b.reviewCount || 0) - (a.reviewCount || 0);
      })
      .slice(0, 12);

    return {
      heroImages: data.heroImages,
      destinations: data.destinations,
      categories: data.categories,
      posts: data.posts,
      tours,
      curatedCollections: data.curatedCollections || [],
      topTours,
      bestSellerTours: topTours.slice(0, 8),
      socialStats: {
        avgRating: averageRating(tours),
        reviewsTotal: data.verifiedReviewCount || totalReviewCount(tours),
        experiencesTotal: tours.length,
      },
    };
  }, [data]);
}
