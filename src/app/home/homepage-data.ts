import { prisma } from '@/lib/prisma';
import type { Prisma } from '@/generated/prisma';
import { estimateReadingTime, HOME_HERO_FALLBACK } from './homeUtils';
import type {
  HomeCategory,
  HomeCuratedCollection,
  HomeDestination,
  HomePageData,
  HomePost,
  HomeReview,
  HomeTour,
} from './types';

// Shared select — keeps queries DRY and avoids over-fetching
const tourSelectFields = {
  id: true,
  slug: true,
  title: true,
  price: true,
  rating: true,
  reviewCount: true,
  status: true,
  mainImage: true,
  durationText: true,
  durationHours: true,
  durationParams: true,
  category: { select: { id: true, name: true, slug: true } },
  location: { select: { id: true, name: true, slug: true, country: true } },
} satisfies Prisma.TourSelect;

function parseDestinationCount(value: string | null | undefined): number {
  if (!value) return 0;
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) return 0;
  return parsed;
}

const EMPTY_HOMEPAGE_DATA: HomePageData = {
  heroImages: HOME_HERO_FALLBACK,
  heroMediaMode: 'category',
  heroVideoUrl: undefined,
  destinations: [],
  categories: [],
  tours: [],
  bestSellers: [],
  curatedCollections: [],
  featuredReviews: [],
  verifiedReviewCount: 0,
  totalTourCount: 0,
  posts: [],
};

function buildCuratedCollections(tours: HomeTour[]): HomeCuratedCollection[] {
  const collections: Array<
    Omit<HomeCuratedCollection, 'tours'> & { match: (tour: HomeTour) => boolean }
  > = [
    {
      id: 'luxury-private',
      badge: 'Luxury Edit',
      title: 'Private yachts and premium escapes',
      description:
        'For travelers who want privacy, polish, and Bosphorus moments worth planning around.',
      href: '/tours?category=Private%20Yachts',
      match: (tour) =>
        tour.category?.name.toLowerCase().includes('private') ||
        tour.title.toLowerCase().includes('private') ||
        tour.title.toLowerCase().includes('yacht'),
    },
    {
      id: 'sunset-tonight',
      badge: 'Most Loved',
      title: 'Sunset and dinner experiences travelers save first',
      description:
        'High-intent evening picks with strong ratings and dependable booking confidence.',
      href: '/tours?q=sunset',
      match: (tour) => {
        const categoryName = tour.category?.name.toLowerCase() || '';
        return (
          tour.title.toLowerCase().includes('sunset') ||
          tour.title.toLowerCase().includes('dinner') ||
          categoryName.includes('sunset') ||
          categoryName.includes('dinner')
        );
      },
    },
    {
      id: 'top-rated-city',
      badge: 'Trip Planner',
      title: 'Easy first choices for Istanbul first-timers',
      description: 'Balanced, top-rated experiences that make itinerary building much easier.',
      href: '/tours?sort=rating',
      match: (tour) => {
        const categoryName = tour.category?.name.toLowerCase() || '';
        return (tour.rating >= 4.5 && tour.reviewCount >= 10) || categoryName.includes('city');
      },
    },
  ];

  return collections
    .map((collection) => ({
      id: collection.id,
      badge: collection.badge,
      title: collection.title,
      description: collection.description,
      href: collection.href,
      tours: tours.filter(collection.match).slice(0, 4),
    }))
    .filter((collection) => collection.tours.length > 0);
}

export async function getHomepageData(): Promise<HomePageData> {
  try {
    return await fetchHomepageData();
  } catch (err) {
    console.error('[homepage-data] Failed to load homepage data:', err);
    return EMPTY_HOMEPAGE_DATA;
  }
}

async function fetchHomepageData(): Promise<HomePageData> {
  function parseHeroImageUrls(raw: string | undefined): string[] {
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter(
            (value): value is string => typeof value === 'string' && value.trim().length > 0
          )
        : [];
    } catch {
      return [];
    }
  }

  // Load hero settings first — heroCategory is needed for the gallery query below.
  const heroSettings = await prisma.siteSetting.findMany({
    where: {
      key: {
        in: [
          'hero_gallery_category',
          'hero_title',
          'hero_subtitle',
          'hero_image_mode',
          'hero_image_urls',
          'hero_video_url',
        ],
      },
    },
  });
  const heroSettingsMap = Object.fromEntries(heroSettings.map((s) => [s.key, s.value]));
  const heroCategory = heroSettingsMap['hero_gallery_category'] || 'fotolar';
  const heroImageMode = heroSettingsMap['hero_image_mode'] || 'category';
  const customHeroImages = parseHeroImageUrls(heroSettingsMap['hero_image_urls']);
  const heroVideoUrl = heroSettingsMap['hero_video_url'] || undefined;

  // Run all remaining DB queries in parallel.
  // toursRaw is now capped at 20 (search autocomplete only).
  // Curated collections use targeted DB queries instead of JS filtering 80 rows.
  const [
    featuredTours,
    galleryImages,
    destinationsRaw,
    locationsRaw,
    categoriesRaw,
    toursRaw,
    reviewsRaw,
    verifiedReviewCount,
    postsRaw,
    totalTourCount,
    luxuryTours,
    sunsetTours,
    topRatedTours,
  ] = await Promise.all([
    prisma.tour.findMany({
      where: { status: 'active', isFeatured: true },
      orderBy: [{ rating: 'desc' }, { reviewCount: 'desc' }],
      take: 8,
      select: tourSelectFields,
    }),
    prisma.galleryImage.findMany({
      where: { category: heroCategory },
      orderBy: [{ orderIndex: 'asc' }, { createdAt: 'desc' }],
      take: 14,
      select: { url: true },
    }),
    prisma.destination.findMany({
      orderBy: [{ orderIndex: 'asc' }, { createdAt: 'desc' }],
      take: 16,
      select: { id: true, name: true, image: true, tourCount: true },
    }),
    prisma.tourLocation.findMany({
      orderBy: { name: 'asc' },
      take: 16,
      select: { id: true, name: true, image: true, country: true },
    }),
    prisma.tourCategory.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true },
    }),
    // Reduced from 80 → 20: only used for search autocomplete now
    prisma.tour.findMany({
      where: { status: 'active' },
      orderBy: [{ rating: 'desc' }, { reviewCount: 'desc' }],
      take: 20,
      select: tourSelectFields,
    }),
    prisma.review.findMany({
      where: { status: 'approved', isFeatured: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        id: true,
        overallRating: true,
        verified: true,
        content: true,
        createdAt: true,
        language: true,
        tourId: true,
        photos: {
          orderBy: { uploadedAt: 'asc' },
          take: 1,
          select: { url: true },
        },
        user: { select: { name: true } },
        tour: { select: { title: true, slug: true } },
      },
    }),
    prisma.review.count({
      where: { status: 'approved', verified: true },
    }),
    prisma.post.findMany({
      where: { status: 'published' },
      orderBy: { date: 'desc' },
      take: 3,
      select: {
        id: true,
        slug: true,
        title: true,
        image: true,
        metaDescription: true,
        date: true,
        categories: true,
        content: true,
      },
    }),
    // Total active tour count — cheaper than fetching rows
    prisma.tour.count({ where: { status: 'active' } }),
    // Targeted curated collection queries — replaces JS filtering of 80 rows
    prisma.tour.findMany({
      where: {
        status: 'active',
        OR: [
          { title: { contains: 'private', mode: 'insensitive' } },
          { title: { contains: 'yacht', mode: 'insensitive' } },
          { category: { name: { contains: 'private', mode: 'insensitive' } } },
        ],
      },
      orderBy: { rating: 'desc' },
      take: 4,
      select: tourSelectFields,
    }),
    prisma.tour.findMany({
      where: {
        status: 'active',
        OR: [
          { title: { contains: 'sunset', mode: 'insensitive' } },
          { title: { contains: 'dinner', mode: 'insensitive' } },
        ],
      },
      orderBy: { rating: 'desc' },
      take: 4,
      select: tourSelectFields,
    }),
    prisma.tour.findMany({
      where: { status: 'active', rating: { gte: 4.5 }, reviewCount: { gte: 10 } },
      orderBy: [{ rating: 'desc' }, { reviewCount: 'desc' }],
      take: 4,
      select: tourSelectFields,
    }),
  ]);

  const tours: HomeTour[] = toursRaw.map((tour) => ({
    ...tour,
    price: Number(tour.price || 0),
    rating: Number(tour.rating || 0),
    reviewCount: Number(tour.reviewCount || 0),
  }));

  // Build best-sellers: featured tours first, then top-rated fallback
  const featuredMapped: HomeTour[] = featuredTours.map((tour) => ({
    ...tour,
    price: Number(tour.price || 0),
    rating: Number(tour.rating || 0),
    reviewCount: Number(tour.reviewCount || 0),
  }));
  const bestSellers = featuredMapped.length > 0 ? featuredMapped : tours.slice(0, 8);

  // Category counts from the smaller search-tours array (close enough for ordering)
  const categoryCounts = tours.reduce<Record<string, number>>((acc, tour) => {
    const name = tour.category?.name;
    if (!name) return acc;
    acc[name] = (acc[name] || 0) + 1;
    return acc;
  }, {});

  // Build curated collections from targeted DB results (no JS filtering of 80 rows)
  const mapTours = (raw: typeof luxuryTours): HomeTour[] =>
    raw.map((t) => ({
      ...t,
      price: Number(t.price || 0),
      rating: Number(t.rating || 0),
      reviewCount: Number(t.reviewCount || 0),
    }));

  const curatedCollections: HomeCuratedCollection[] = [
    {
      id: 'luxury-private',
      badge: 'Luxury Edit',
      title: 'Private yachts and premium escapes',
      description:
        'For travelers who want privacy, polish, and Bosphorus moments worth planning around.',
      href: '/tours?category=Private%20Yachts',
      tours: mapTours(luxuryTours),
    },
    {
      id: 'sunset-tonight',
      badge: 'Most Loved',
      title: 'Sunset and dinner experiences travelers save first',
      description:
        'High-intent evening picks with strong ratings and dependable booking confidence.',
      href: '/tours?q=sunset',
      tours: mapTours(sunsetTours),
    },
    {
      id: 'top-rated-city',
      badge: 'Trip Planner',
      title: 'Easy first choices for Istanbul first-timers',
      description: 'Balanced, top-rated experiences that make itinerary building much easier.',
      href: '/tours?sort=rating',
      tours: mapTours(topRatedTours),
    },
  ].filter((c) => c.tours.length > 0);

  const galleryHeroImages = galleryImages.map((image) => image.url).filter(Boolean);
  const heroImages =
    heroImageMode === 'custom' && customHeroImages.length > 0
      ? customHeroImages
      : galleryHeroImages;

  let destinations: HomeDestination[] = destinationsRaw.map((destination) => ({
    id: destination.id,
    name: destination.name,
    image: destination.image,
    country: null,
    experienceCount: parseDestinationCount(destination.tourCount),
  }));

  if (!destinations.length) {
    // Fall back to location rows — use tour counts from search-tours array
    const locationCounts = tours.reduce<Record<string, number>>((acc, tour) => {
      const name = tour.location?.name;
      if (!name) return acc;
      acc[name] = (acc[name] || 0) + 1;
      return acc;
    }, {});
    destinations = locationsRaw.map((location) => ({
      id: location.id,
      name: location.name,
      image: location.image,
      country: location.country,
      experienceCount: locationCounts[location.name] || 0,
    }));
  }

  destinations = destinations.sort((a, b) => b.experienceCount - a.experienceCount).slice(0, 12);

  const categories: HomeCategory[] = categoriesRaw
    .map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      experienceCount: categoryCounts[category.name] || 0,
    }))
    .filter((category) => category.experienceCount > 0)
    .slice(0, 12);

  const featuredReviews: HomeReview[] = reviewsRaw.map((review) => ({
    id: review.id,
    userName: review.user?.name || 'Verified Traveler',
    rating: review.overallRating,
    verified: review.verified,
    comment: review.content,
    createdAt: review.createdAt.toISOString(),
    language: review.language,
    tourId: review.tourId,
    tourTitle: review.tour.title,
    tourSlug: review.tour.slug,
    image: review.photos[0]?.url || null,
  }));

  const posts: HomePost[] = postsRaw.map((post) => ({
    id: post.id,
    slug: post.slug,
    title: post.title,
    image: post.image,
    metaDescription: post.metaDescription,
    date: post.date.toISOString(),
    categories: post.categories || [],
    readingTimeMinutes: estimateReadingTime(post.content, 4),
  }));

  return {
    heroImages: heroImages.length ? heroImages : HOME_HERO_FALLBACK,
    heroMediaMode:
      heroImageMode === 'custom' || heroImageMode === 'video' ? heroImageMode : 'category',
    heroVideoUrl,
    heroTitle: heroSettingsMap['hero_title'] || undefined,
    heroSubtitle: heroSettingsMap['hero_subtitle'] || undefined,
    destinations,
    categories,
    tours,
    bestSellers,
    curatedCollections,
    featuredReviews,
    verifiedReviewCount,
    totalTourCount,
    posts,
  };
}
