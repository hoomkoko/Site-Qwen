export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@/generated/prisma';
import { hiddenTourOptionStatuses } from '@sealand/catalog-types';
import {
  errorResponse,
  successResponse,
  logApiTrace,
  startRequestTrace,
  withTraceHeaders,
} from '@/lib/api-utils';
import { log } from '@/lib/logger';
import { serializeReview } from '@/lib/reviews';

const publicTourDetailSelect = {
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
    orderBy: [{ isDefault: 'desc' }, { isPopular: 'desc' }, { sortOrder: 'asc' }],
  },
  reviews: {
    where: { status: 'approved' },
    include: {
      user: { select: { id: true, name: true, image: true } },
      ratings: true,
      photos: { orderBy: { uploadedAt: 'asc' } },
    },
    orderBy: [{ verified: 'desc' }, { createdAt: 'desc' }],
  },
} satisfies Prisma.TourSelect;

type Params = { params: Promise<{ id: string }> };

// GET /api/tours/[id] — public single tour
export async function GET(req: NextRequest, { params }: Params) {
  const trace = startRequestTrace(req, '/api/tours/[id]');
  try {
    const { id } = await params;

    // Support lookup by slug or id
    const tour = await prisma.tour.findFirst({
      where: { status: 'active', OR: [{ id }, { slug: id }] },
      select: publicTourDetailSelect,
    });

    if (!tour) {
      logApiTrace(trace, {
        event: 'API_TOUR_DETAIL',
        statusCode: 404,
        level: 'warn',
        details: { id },
      });
      return errorResponse('Tour not found', 404);
    }
    const response = successResponse({
      ...tour,
      reviews: await Promise.all(tour.reviews.map((review) => serializeReview(review))),
    });
    logApiTrace(trace, {
      event: 'API_TOUR_DETAIL',
      statusCode: 200,
      details: { id, reviewCount: tour.reviewCount, reviewsReturned: tour.reviews.length },
    });
    return withTraceHeaders(response, trace);
  } catch (err: unknown) {
    log('error', 'TOUR_DETAIL_ERROR', { details: { error: String(err) } });
    logApiTrace(trace, {
      event: 'API_TOUR_DETAIL',
      statusCode: 500,
      level: 'error',
      details: { error: String(err) },
    });
    return errorResponse('Internal server error', 500);
  }
}
