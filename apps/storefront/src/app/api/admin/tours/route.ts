export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { prisma } from '@/lib/prisma';
import { requireAdmin, AuthError } from '@/lib/auth';
import { errorResponse, parsePagination, successResponse } from '@/lib/api-utils';

function hasMeaningfulText(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0;
}

function countNonEmptyStrings(values: unknown) {
  if (!Array.isArray(values)) {
    return 0;
  }

  return values.filter((value) => hasMeaningfulText(value)).length;
}

function getMeetingPointsCount(meetingInfo: unknown) {
  if (!meetingInfo || typeof meetingInfo !== 'object' || Array.isArray(meetingInfo)) {
    return 0;
  }

  const value = (meetingInfo as { meetingPoints?: unknown }).meetingPoints;
  return Array.isArray(value) ? value.length : 0;
}

function getCompletenessMeta(tour: {
  slug?: string | null;
  mainImage?: string | null;
  gallery?: string[] | null;
  highlights?: string[] | null;
  includes?: string[] | null;
  meetingInfo?: unknown;
  itinerary?: unknown;
  pricingType?: string | null;
}) {
  const checks = [
    { key: 'slug', label: 'Slug ready', pass: hasMeaningfulText(tour.slug) },
    { key: 'mainImage', label: 'Main image set', pass: hasMeaningfulText(tour.mainImage) },
    {
      key: 'gallery',
      label: 'Gallery has 5+ images',
      pass: countNonEmptyStrings(tour.gallery) >= 5,
    },
    {
      key: 'highlights',
      label: 'Highlights filled',
      pass: countNonEmptyStrings(tour.highlights) >= 3,
    },
    { key: 'includes', label: 'Inclusions filled', pass: countNonEmptyStrings(tour.includes) >= 2 },
    {
      key: 'meeting',
      label: 'Meeting points configured',
      pass: getMeetingPointsCount(tour.meetingInfo) > 0,
    },
    {
      key: 'itinerary',
      label: 'Itinerary exists',
      pass: Array.isArray(tour.itinerary) && tour.itinerary.length > 0,
    },
    { key: 'pricing', label: 'Pricing mode set', pass: hasMeaningfulText(tour.pricingType) },
  ];

  const completed = checks.filter((check) => check.pass).length;

  return {
    score: Math.round((completed / checks.length) * 100),
    issues: checks.filter((check) => !check.pass).map((check) => check.label),
  };
}

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
    const status = req.nextUrl.searchParams.get('status');
    const categoryId = req.nextUrl.searchParams.get('categoryId');
    const locationId = req.nextUrl.searchParams.get('locationId');
    const featured = req.nextUrl.searchParams.get('featured');
    const pricingType = req.nextUrl.searchParams.get('pricingType');
    const hasMissingMedia = req.nextUrl.searchParams.get('hasMissingMedia');
    const hasMissingContent = req.nextUrl.searchParams.get('hasMissingContent');
    const missingHighlights = req.nextUrl.searchParams.get('missingHighlights');
    const lowRated = req.nextUrl.searchParams.get('lowRated');
    const updatedAfter = req.nextUrl.searchParams.get('updatedAfter');
    const q = req.nextUrl.searchParams.get('q');
    const sort = req.nextUrl.searchParams.get('sort') ?? 'updated_desc';

    const where: Record<string, unknown> = {};

    if (status && status !== 'all') {
      where.status = status;
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (locationId) {
      where.locationId = locationId;
    }

    if (featured === 'true') {
      where.isFeatured = true;
    }

    if (featured === 'false') {
      where.isFeatured = false;
    }

    if (pricingType) {
      where.pricingType = pricingType;
    }

    if (updatedAfter) {
      where.updatedAt = { gte: new Date(updatedAfter) };
    }

    if (lowRated === 'true') {
      where.rating = { lt: 4 };
    }

    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { slug: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (
      hasMissingMedia === 'true' ||
      hasMissingContent === 'true' ||
      missingHighlights === 'true'
    ) {
      const missingChecks: Record<string, unknown>[] = [];

      if (hasMissingMedia === 'true') {
        missingChecks.push({ mainImage: null }, { gallery: { isEmpty: true } });
      }

      if (missingHighlights === 'true') {
        missingChecks.push({ highlights: { isEmpty: true } });
      }

      if (hasMissingContent === 'true') {
        missingChecks.push(
          { slug: null },
          { slug: '' },
          { mainImage: null },
          { highlights: { isEmpty: true } },
          { includes: { isEmpty: true } }
        );
      }

      where.AND = [...(Array.isArray(where.AND) ? where.AND : []), { OR: missingChecks }];
    }

    const orderBy =
      sort === 'price_asc'
        ? { price: 'asc' as const }
        : sort === 'price_desc'
          ? { price: 'desc' as const }
          : sort === 'rating_desc'
            ? { rating: 'desc' as const }
            : sort === 'quality_desc'
              ? { reviewCount: 'desc' as const }
              : { updatedAt: 'desc' as const };

    const [tours, total] = await Promise.all([
      prisma.tour.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          location: { select: { id: true, name: true, slug: true, country: true } },
          _count: { select: { bookings: true, reviews: true, wishlist: true, tourOptions: true } },
        },
      }),
      prisma.tour.count({ where }),
    ]);

    const enrichedTours = tours.map((tour) => {
      const completeness = getCompletenessMeta(tour);

      return {
        ...tour,
        completeness,
      };
    });

    return successResponse({
      tours: enrichedTours,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
