import type { Metadata } from 'next';
import { hiddenTourOptionStatuses } from '@sealand/catalog-types';
import { prisma } from '@/lib/prisma';
import { serializeReview } from '@/lib/reviews';
import TourDetailClient from './TourDetailClient';

export const dynamic = 'force-dynamic';

const BASE_URL = (
  process.env.NEXT_PUBLIC_BASE_URL || 'https://sitesealandtrip.duckdns.org'
).replace(/\/$/, '');

interface Props {
  params: Promise<{ id: string }>;
}

/** Full select matching the public API shape that buildViewModel() expects. */
const tourDetailSelect = {
  id: true,
  title: true,
  slug: true,
  description: true,
  price: true,
  durationParams: true,
  durationText: true,
  durationHours: true,
  includes: true,
  excludes: true,
  currency: true,
  capacity: true,
  mainImage: true,
  gallery: true,
  badge: true,
  highlights: true,
  itinerary: true,
  rating: true,
  reviewCount: true,
  pricingType: true,
  customTag: true,
  basePriceDiscount: true,
  adultPrice: true,
  adultDiscount: true,
  childPrice: true,
  childDiscount: true,
  infantPrice: true,
  infantDiscount: true,
  isGroupPackage: true,
  isFeatured: true,
  packageTourIds: true,
  comboDiscount: true,
  otaPrice: true,
  importantInfo: true,
  guideInfo: true,
  meetingInfo: true,
  tourContent: true,
  startDate: true,
  endDate: true,
  status: true,
  subtitle: true,
  videoUrl: true,
  verticalVideo: true,
  createdAt: true,
  updatedAt: true,
  category: true,
  location: true,
  cancellationPolicy: true,
  tourOptions: {
    where: { status: { notIn: [...hiddenTourOptionStatuses] } },
    orderBy: [
      { isDefault: 'desc' as const },
      { isPopular: 'desc' as const },
      { sortOrder: 'asc' as const },
    ],
  },
  reviews: {
    where: { status: 'approved' },
    include: {
      user: { select: { id: true, name: true, image: true } },
      ratings: true,
      photos: { orderBy: { uploadedAt: 'asc' as const } },
    },
    orderBy: [{ verified: 'desc' as const }, { createdAt: 'desc' as const }],
  },
};

function resolveCanonicalOfferPrice(tour: {
  price: number;
  tourOptions: Array<{ price: number; isDefault: boolean; sortOrder: number }>;
}) {
  const pricedOptions = tour.tourOptions
    .filter((option) => option.price > 0)
    .sort((left, right) => left.price - right.price);
  const sourceOption =
    pricedOptions[0] ??
    tour.tourOptions.find((option) => option.isDefault) ??
    tour.tourOptions[0] ??
    null;

  return sourceOption?.price ?? tour.price;
}

/** Recursively convert Date instances to ISO strings for safe serialization. */
function serializeDates(obj: unknown): unknown {
  if (obj instanceof Date) return obj.toISOString();
  if (Array.isArray(obj)) return obj.map(serializeDates);
  if (obj !== null && typeof obj === 'object') {
    return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, serializeDates(v)]));
  }
  return obj;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const tour = await prisma.tour.findFirst({
    where: { OR: [{ id }, { slug: id }] },
    select: {
      title: true,
      description: true,
      mainImage: true,
      price: true,
      currency: true,
      rating: true,
      reviewCount: true,
      slug: true,
      id: true,
    },
  });

  if (!tour) return { title: 'Tour Not Found | SeaLand Trip' };

  const desc = tour.description?.slice(0, 160) ?? '';
  const url = `${BASE_URL}/tours/${tour.slug || tour.id}`;

  return {
    title: `${tour.title} | SeaLand Trip`,
    description: desc,
    openGraph: {
      title: tour.title,
      description: desc,
      images: tour.mainImage ? [{ url: tour.mainImage }] : [],
      type: 'website',
      url,
    },
    alternates: { canonical: url },
  };
}

export default async function TourPage({ params }: Props) {
  const { id } = await params;
  const tour = await prisma.tour.findFirst({
    where: { status: 'active', OR: [{ id }, { slug: id }] },
    select: tourDetailSelect,
  });

  // Serialize for client: convert Dates + flatten reviews
  const initialTour = tour
    ? (serializeDates({
        ...tour,
        reviews: await Promise.all(tour.reviews.map(serializeReview)),
      }) as Record<string, unknown>)
    : undefined;

  const jsonLd = tour
    ? {
        '@context': 'https://schema.org',
        '@type': 'TouristAttraction',
        name: tour.title,
        description: tour.description ?? '',
        image: tour.mainImage ?? '',
        url: `${BASE_URL}/tours/${tour.slug || tour.id}`,
        offers: {
          '@type': 'Offer',
          price: resolveCanonicalOfferPrice(tour),
          priceCurrency: tour.currency,
          availability: 'https://schema.org/InStock',
        },
        ...(tour.reviewCount > 0
          ? {
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: tour.rating,
                reviewCount: tour.reviewCount,
              },
            }
          : {}),
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <TourDetailClient initialTour={initialTour} />
    </>
  );
}
