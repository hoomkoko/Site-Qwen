import type { Metadata } from 'next';
import { Prisma } from '@/generated/prisma';
import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { DEFAULT_MAX_PRICE } from './tourUtils';
import ToursPageClient, {
  type ListingCategory,
  type ListingLocation,
  type ListingTour,
  type ToursPageInitialFilters,
} from './ToursPageClient';

export const revalidate = 60;

type PageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function formatFacetLabel(value: string): string {
  return value
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function getSingleParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

function parseListParam(value: string | string[] | undefined): string[] {
  const single = getSingleParam(value);
  if (!single) return [];
  return single
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function parseNumberParam(value: string | string[] | undefined): number | null {
  const single = getSingleParam(value);
  if (!single) return null;
  const parsed = Number(single);
  return Number.isFinite(parsed) ? parsed : null;
}

function getTourOrder(sortBy: string): Prisma.TourOrderByWithRelationInput[] {
  switch (sortBy) {
    case 'price-low':
      return [{ price: 'asc' }, { createdAt: 'desc' }];
    case 'price-high':
      return [{ price: 'desc' }, { createdAt: 'desc' }];
    case 'rating':
      return [{ rating: 'desc' }, { reviewCount: 'desc' }, { createdAt: 'desc' }];
    case 'newest':
      return [{ createdAt: 'desc' }];
    default:
      return [{ reviewCount: 'desc' }, { rating: 'desc' }, { createdAt: 'desc' }];
  }
}

function getDurationFilters(selectedDurations: string[]): Prisma.TourWhereInput[] {
  const filters: Prisma.TourWhereInput[] = [];

  for (const duration of selectedDurations) {
    if (duration === 'short') filters.push({ durationHours: { lte: 3 } });
    else if (duration === 'medium') filters.push({ durationHours: { gt: 3, lte: 6 } });
    else if (duration === 'long') filters.push({ durationHours: { gt: 6 } });
  }

  return filters;
}

function computeContentQuality(tour: ListingTour): number {
  let score = 0;
  if (tour.mainImage) score += 3;
  if ((tour.adultPrice ?? tour.price) > 0) score += 2;
  if (tour.durationHours != null && tour.durationHours > 0) score += 1;
  if (tour.highlights.length > 0) score += 1;
  if (tour.rating > 0 && tour.reviewCount > 0) score += 2;
  if (tour.subtitle || tour.description) score += 1;
  if (tour.title.length >= 15) score += 1;
  return score;
}

const CONTENT_QUALITY_THRESHOLD = 6;

const getFilterFacets = unstable_cache(
  async () =>
    Promise.all([
      prisma.tourCategory.findMany({
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          slug: true,
          _count: {
            select: {
              tours: true,
            },
          },
        },
      }),
      prisma.tourLocation.findMany({
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          slug: true,
          country: true,
          _count: {
            select: {
              tours: true,
            },
          },
        },
      }),
    ]),
  ['tour-filter-facets'],
  { revalidate: 300, tags: ['tour-facets'] }
);

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = searchParams ? await searchParams : {};
  const query = getSingleParam(params.q)?.trim();
  const category = parseListParam(params.category)[0];
  const location = parseListParam(params.location)[0];

  const titleParts = [
    query ? `"${query}"` : null,
    category ? formatFacetLabel(category) : null,
    location ? formatFacetLabel(location) : null,
    'Tours & Experiences',
    '| SeaLand Trip',
  ].filter(Boolean);

  const descriptionParts = [
    query ? `Search results for ${query}.` : null,
    category ? `Browse ${formatFacetLabel(category)} tours.` : null,
    location ? `Discover experiences in ${formatFacetLabel(location)}.` : null,
    'Find top-rated Istanbul tours, Bosphorus cruises, sunset dinners, and private yacht experiences with flexible booking options.',
  ].filter(Boolean);

  return {
    title: titleParts.join(' '),
    description: descriptionParts.join(' '),
  };
}

export default async function ToursPage({ searchParams }: PageProps) {
  const params = searchParams ? await searchParams : {};

  const selectedCategories = parseListParam(params.category);
  const selectedLocations = parseListParam(params.location);
  const selectedDurations = parseListParam(params.duration);
  const maxPriceParam = parseNumberParam(params.maxPrice);
  const searchQuery = getSingleParam(params.q)?.trim() ?? '';
  const sortBy = getSingleParam(params.sort) ?? 'recommended';

  const durationFilters = getDurationFilters(selectedDurations);
  const priceAgg = await prisma.tour.aggregate({
    where: { status: 'active' },
    _max: { price: true },
  });
  const maxAvailablePrice = Math.ceil(Number(priceAgg._max.price ?? DEFAULT_MAX_PRICE) / 50) * 50;
  const maxPrice =
    maxPriceParam !== null ? Math.min(Math.max(maxPriceParam, 0), maxAvailablePrice) : null;

  const where: Prisma.TourWhereInput = {
    status: 'active',
    ...(selectedCategories.length > 0
      ? { category: { is: { slug: { in: selectedCategories } } } }
      : {}),
    ...(selectedLocations.length > 0
      ? { location: { is: { slug: { in: selectedLocations } } } }
      : {}),
    ...(maxPrice !== null && maxPrice < maxAvailablePrice ? { price: { lte: maxPrice } } : {}),
    ...(durationFilters.length > 0 ? { OR: durationFilters } : {}),
    ...(searchQuery
      ? {
          AND: [
            {
              OR: [
                { title: { contains: searchQuery, mode: 'insensitive' } },
                { subtitle: { contains: searchQuery, mode: 'insensitive' } },
                { description: { contains: searchQuery, mode: 'insensitive' } },
                { slug: { contains: searchQuery, mode: 'insensitive' } },
                { badge: { contains: searchQuery, mode: 'insensitive' } },
                { customTag: { contains: searchQuery, mode: 'insensitive' } },
                { highlights: { has: searchQuery } },
                {
                  category: {
                    is: { name: { contains: searchQuery, mode: 'insensitive' } },
                  },
                },
                {
                  location: {
                    is: { name: { contains: searchQuery, mode: 'insensitive' } },
                  },
                },
              ],
            },
          ],
        }
      : {}),
  };

  const [rawTours, [categories, locations]] = await Promise.all([
    prisma.tour.findMany({
      where,
      orderBy: getTourOrder(sortBy),
      select: {
        id: true,
        title: true,
        subtitle: true,
        description: true,
        slug: true,
        price: true,
        mainImage: true,
        gallery: true,
        sideImages: true,
        videoUrl: true,
        badge: true,
        highlights: true,
        customTag: true,
        rating: true,
        reviewCount: true,
        durationText: true,
        durationHours: true,
        adultPrice: true,
        adultDiscount: true,
        basePriceDiscount: true,
        isGroupPackage: true,
        meetingInfo: true,
        currency: true,
        category: { select: { id: true, name: true, slug: true, color: true } },
        location: { select: { id: true, name: true, slug: true } },
      },
    }) as Promise<ListingTour[]>,
    getFilterFacets(),
  ]);

  const tours =
    sortBy === 'recommended'
      ? [...rawTours].sort((a, b) => {
          const aWeak = computeContentQuality(a) < CONTENT_QUALITY_THRESHOLD;
          const bWeak = computeContentQuality(b) < CONTENT_QUALITY_THRESHOLD;
          if (aWeak !== bWeak) return aWeak ? 1 : -1;
          return 0;
        })
      : rawTours;

  const initialFilters: ToursPageInitialFilters = {
    searchQuery,
    selectedCategories,
    selectedLocations,
    selectedDurations,
    maxPrice: maxPrice !== null ? maxPrice : maxAvailablePrice,
    sortBy,
  };

  const normalizedCategories: ListingCategory[] = categories.map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    count: category._count.tours,
  }));

  const normalizedLocations: ListingLocation[] = locations.map((location) => ({
    id: location.id,
    name: location.name,
    slug: location.slug,
    country: location.country,
    count: location._count.tours,
  }));

  return (
    <ToursPageClient
      initialTours={tours}
      categories={normalizedCategories}
      locations={normalizedLocations}
      initialFilters={initialFilters}
      maxAvailablePrice={maxAvailablePrice}
    />
  );
}
