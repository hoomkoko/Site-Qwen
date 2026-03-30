import { prisma } from '@/lib/prisma';
import { estimateReadingTime, HOME_HERO_FALLBACK } from './homeUtils';
import type { HomeCategory, HomeDestination, HomePageData, HomePost, HomeReview, HomeTour } from './types';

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
  featuredReviews: [],
  verifiedReviewCount: 0,
  posts: [],
};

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
      select: { id: true, name: true, image: true, country: true },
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
    image: destination.image,
    country: null,
    experienceCount: parseDestinationCount(destination.tourCount),
  }));

  if (!destinations.length) {
    destinations = locationsRaw.map((location) => ({
      id: location.id,
      name: location.name,
      image: location.image,
      country: location.country,
      experienceCount: locationCounts[location.name] || 0,
    }));
  }

  destinations = destinations
    .map((destination) => ({
      ...destination,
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
    featuredReviews,
    verifiedReviewCount,
    posts,
  };
}
