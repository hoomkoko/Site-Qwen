export interface HomeCategory {
  id: string;
  name: string;
  slug?: string;
  experienceCount: number;
}

export interface HomeDestination {
  id: string;
  name: string;
  slug: string | null;
  image: string | null;
  country: string | null;
  region?: string | null;
  experienceCount: number;
}

export interface HomeTour {
  id: string;
  slug: string | null;
  title: string;
  price: number;
  rating: number;
  reviewCount: number;
  status: string;
  mainImage: string | null;
  durationText: string | null;
  durationHours: number | null;
  durationParams?: unknown;
  category: {
    id: string;
    name: string;
    slug: string;
  } | null;
  location: {
    id: string;
    name: string;
    slug: string;
    country: string | null;
  } | null;
}

export interface HomeReview {
  id: string;
  userName: string;
  rating: number;
  verified: boolean;
  comment: string | null;
  createdAt: string;
  language: string | null;
  tourId: string;
  tourTitle: string;
  tourSlug: string | null;
  image: string | null;
}

export interface HomePost {
  id: string;
  slug: string;
  title: string;
  image: string | null;
  metaDescription: string | null;
  date: string;
  categories: string[];
  readingTimeMinutes: number;
}

export interface HomeCuratedCollection {
  id: string;
  badge: string;
  title: string;
  description: string;
  href: string;
  tours: HomeTour[];
}

export type HomeSearchSuggestionType =
  | 'destination'
  | 'tour'
  | 'category'
  | 'recent'
  | 'top-search';

export type HomeSearchGroupId = 'recent' | 'top-searches' | 'destinations' | 'categories' | 'tours';

export interface HomeSearchSuggestion {
  id: string;
  type: HomeSearchSuggestionType;
  label: string;
  sublabel: string;
  href: string;
  image?: string | null;
  searchValue?: string;
}

export interface HomeSearchSuggestionGroup {
  id: HomeSearchGroupId;
  items: HomeSearchSuggestion[];
}

export interface HomePageData {
  heroImages: string[];
  heroMediaMode?: 'category' | 'custom' | 'video';
  heroVideoUrl?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  destinations: HomeDestination[];
  categories: HomeCategory[];
  tours: HomeTour[];
  bestSellers: HomeTour[];
  curatedCollections: HomeCuratedCollection[];
  featuredReviews: HomeReview[];
  verifiedReviewCount: number;
  totalTourCount: number;
  posts: HomePost[];
}
