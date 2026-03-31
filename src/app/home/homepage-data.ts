import { prisma } from '@/lib/prisma';
import { estimateReadingTime, HOME_HERO_FALLBACK } from './homeUtils';
import type { HomeCategory, HomeCuratedCollection, HomeDestination, HomePageData, HomePost, HomeReview, HomeTour } from './types';

function parseDestinationCount(value: string | null | undefined): number {
  if (!value) return 0;
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) return 0;
  return parsed;
}

const EMPTY_HOMEPAGE_DATA: HomePageData = {
  heroImages: HOME_HERO_FALLBACK,
  destinations: [],
  categories: [],
  tours: [],
  curatedCollections: [],
  featuredReviews: [],
  verifiedReviewCount: 0,
  posts: [],
};

function buildCuratedCollections(tours: HomeTour[]): HomeCuratedCollection[] {
  const collections: Array<Omit<HomeCuratedCollection, 'tours'> & { match: (tour: HomeTour) => boolean }> = [
    {
      id: 'luxury-private',
      badge: 'Luxury Edit',
      title: 'Private yachts and premium escapes',
      description: 'For travelers who want privacy, polish, and Bosphorus moments worth planning around.',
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
      description: 'High-intent evening picks with strong ratings and dependable booking confidence.',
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
  const [galleryImages, destinationsRaw, locationsRaw, categoriesRaw, toursRaw, reviewsRaw, verifiedReviewCount, postsRaw] = await Promise.all([
    prisma.galleryImage.findMany({
      where: { category: 'fotolar' },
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
      select: { id: true, name: true, slug: true, image: true, country: true },
    }),
    prisma.tourCategory.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true },
    }),
    prisma.tour.findMany({
      where: { status: 'active' },
      orderBy: [{ rating: 'desc' }, { reviewCount: 'desc' }, { createdAt: 'desc' }],
      take: 80,
      select: {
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
      },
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
  ]);

  const tours: HomeTour[] = toursRaw.map((tour) => ({
    ...tour,
    price: Number(tour.price || 0),
    rating: Number(tour.rating || 0),
    reviewCount: Number(tour.reviewCount || 0),
  }));

  const locationCounts = tours.reduce<Record<string, number>>((acc, tour) => {
    const name = tour.location?.name;
    if (!name) return acc;
    acc[name] = (acc[name] || 0) + 1;
    return acc;
  }, {});

  const locationMeta = locationsRaw.reduce<Record<string, { slug: string; country: string | null; image: string | null }>>((acc, location) => {
    acc[location.name] = {
      slug: location.slug,
      country: location.country,
      image: location.image,
    };
    return acc;
  }, {});

  const categoryCounts = tours.reduce<Record<string, number>>((acc, tour) => {
    const name = tour.category?.name;
    if (!name) return acc;
    acc[name] = (acc[name] || 0) + 1;
    return acc;
  }, {});

  const heroImages = galleryImages.map((image) => image.url).filter(Boolean);

  let destinations: HomeDestination[] = destinationsRaw.map((destination) => ({
    id: destination.id,
    name: destination.name,
    slug: locationMeta[destination.name]?.slug ?? null,
    image: destination.image || locationMeta[destination.name]?.image || null,
    country: locationMeta[destination.name]?.country ?? null,
    experienceCount: parseDestinationCount(destination.tourCount),
  }));

  if (!destinations.length) {
    destinations = locationsRaw.map((location) => ({
      id: location.id,
      name: location.name,
      slug: location.slug,
      image: location.image,
      country: location.country,
      experienceCount: locationCounts[location.name] || 0,
    }));
  }

  destinations = destinations
    .map((destination) => ({
      ...destination,
      slug: destination.slug ?? locationMeta[destination.name]?.slug ?? null,
      experienceCount: destination.experienceCount || locationCounts[destination.name] || 0,
    }))
    .sort((a, b) => b.experienceCount - a.experienceCount)
    .slice(0, 12);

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
    destinations,
    categories,
    tours,
    curatedCollections: buildCuratedCollections(tours),
    featuredReviews,
    verifiedReviewCount,
    posts,
  };
}
