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
import { tourFilterSchema, validateQuery } from '@/lib/validations';

// Full select — used for fields=full (default)
const publicTourSelect = {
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
  tourOptions: {
    where: { status: { notIn: [...hiddenTourOptionStatuses] } },
    orderBy: [
      { isDefault: 'desc' as const },
      { isPopular: 'desc' as const },
      { sortOrder: 'asc' as const },
    ],
  },
} satisfies Prisma.TourSelect;

// Light select — fields=light, excludes heavy fields for listing cards
const lightTourSelect = {
  id: true,
  title: true,
  slug: true,
  price: true,
  currency: true,
  mainImage: true,
  badge: true,
  customTag: true,
  rating: true,
  reviewCount: true,
  durationText: true,
  durationHours: true,
  capacity: true,
  status: true,
  subtitle: true,
  pricingType: true,
  adultPrice: true,
  adultDiscount: true,
  childPrice: true,
  childDiscount: true,
  infantPrice: true,
  infantDiscount: true,
  basePriceDiscount: true,
  isGroupPackage: true,
  isFeatured: true,
  otaPrice: true,
  createdAt: true,
  category: { select: { id: true, name: true, slug: true } },
  location: { select: { id: true, name: true, slug: true } },
  tourOptions: {
    where: { status: { notIn: [...hiddenTourOptionStatuses] } },
    select: {
      id: true,
      title: true,
      price: true,
      childPrice: true,
      originalPrice: true,
      discountPct: true,
      pricingType: true,
      isPopular: true,
      isDefault: true,
      sortOrder: true,
      status: true,
    },
    orderBy: [
      { isDefault: 'desc' as const },
      { isPopular: 'desc' as const },
      { sortOrder: 'asc' as const },
    ],
  },
} satisfies Prisma.TourSelect;

// GET /api/tours — public list with filters, cursor & page pagination
export async function GET(req: NextRequest) {
  const trace = startRequestTrace(req, '/api/tours');
  try {
    const queryValidation = validateQuery(tourFilterSchema, req.nextUrl.searchParams);
    if (!queryValidation.success) return withTraceHeaders(queryValidation.response, trace);

    const {
      page,
      limit,
      category,
      location,
      search,
      minPrice,
      maxPrice,
      minDuration,
      maxDuration,
      minRating,
      dateFrom,
      dateTo,
      sort,
      fields,
      cursor,
    } = queryValidation.data;
    const skip = (page - 1) * limit;

    const where: Prisma.TourWhereInput = { status: 'active' };
    if (category) where.category = { slug: category };
    if (location) where.location = { slug: location };
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {
        ...(minPrice !== undefined ? { gte: minPrice } : {}),
        ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
      };
    }
    if (minDuration !== undefined || maxDuration !== undefined) {
      where.durationHours = {
        ...(minDuration !== undefined ? { gte: minDuration } : {}),
        ...(maxDuration !== undefined ? { lte: maxDuration } : {}),
      };
    }
    if (minRating !== undefined) where.rating = { gte: minRating };
    if (dateFrom) where.endDate = { gte: new Date(dateFrom) };
    if (dateTo) where.startDate = { lte: new Date(dateTo) };

    let orderBy: Prisma.TourOrderByWithRelationInput = { createdAt: 'desc' };
    if (sort === 'price_asc') orderBy = { price: 'asc' };
    else if (sort === 'price_desc') orderBy = { price: 'desc' };
    else if (sort === 'rating') orderBy = { rating: 'desc' };
    else if (sort === 'newest') orderBy = { createdAt: 'desc' };
    else if (sort === 'most_booked') orderBy = { reviewCount: 'desc' };

    const selectObj = fields === 'light' ? lightTourSelect : publicTourSelect;

    // When a search query is present, use PostgreSQL full-text search (tsvector + GIN index)
    if (search && search.trim().length > 0) {
      const searchTerm = search.trim();

      const conditions: Prisma.Sql[] = [Prisma.sql`status = 'active'`];

      if (category) {
        conditions.push(
          Prisma.sql`"categoryId" IN (SELECT id FROM "TourCategory" WHERE slug = ${category})`
        );
      }
      if (location) {
        conditions.push(
          Prisma.sql`"locationId" IN (SELECT id FROM "TourLocation" WHERE slug = ${location})`
        );
      }
      if (minPrice !== undefined) {
        conditions.push(Prisma.sql`price >= ${minPrice}`);
      }
      if (maxPrice !== undefined) {
        conditions.push(Prisma.sql`price <= ${maxPrice}`);
      }
      if (minDuration !== undefined) {
        conditions.push(Prisma.sql`"durationHours" >= ${minDuration}`);
      }
      if (maxDuration !== undefined) {
        conditions.push(Prisma.sql`"durationHours" <= ${maxDuration}`);
      }
      if (minRating !== undefined) {
        conditions.push(Prisma.sql`rating >= ${minRating}`);
      }
      if (dateFrom) {
        conditions.push(Prisma.sql`"endDate" >= ${new Date(dateFrom)}`);
      }
      if (dateTo) {
        conditions.push(Prisma.sql`"startDate" <= ${new Date(dateTo)}`);
      }

      // Count matching tours for pagination
      const countRows = await prisma.$queryRaw<{ count: bigint }[]>(
        Prisma.sql`SELECT COUNT(*)::bigint AS count FROM "Tour"
          WHERE search_vector @@ plainto_tsquery('simple', ${searchTerm})
          AND ${Prisma.join(conditions, ' AND ')}`
      );
      const total = Number(countRows[0]?.count ?? 0);

      // Fetch IDs ordered by relevance score
      const rawResults = await prisma.$queryRaw<{ id: string }[]>(
        Prisma.sql`SELECT id FROM "Tour"
          WHERE search_vector @@ plainto_tsquery('simple', ${searchTerm})
          AND ${Prisma.join(conditions, ' AND ')}
          ORDER BY ts_rank(search_vector, plainto_tsquery('simple', ${searchTerm})) DESC
          LIMIT ${limit} OFFSET ${skip}`
      );

      const tourIds = rawResults.map((r) => r.id);

      const tours =
        tourIds.length > 0
          ? await prisma.tour.findMany({
              where: { id: { in: tourIds }, status: 'active' },
              select: selectObj,
            })
          : [];

      // Restore rank order
      const tourMap = new Map(tours.map((t) => [(t as { id: string }).id, t]));
      const orderedTours = tourIds.map((id) => tourMap.get(id)).filter(Boolean);

      const response = successResponse({
        tours: orderedTours,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          nextCursor: null,
          hasMore: skip + orderedTours.length < total,
        },
      });
      logApiTrace(trace, {
        event: 'API_TOURS_LIST',
        statusCode: 200,
        details: {
          mode: 'search',
          limit,
          page,
          total,
          returned: orderedTours.length,
          search: searchTerm,
        },
      });
      return withTraceHeaders(response, trace);
    }

    // Cursor-based pagination (if cursor provided), else page-based
    let paginationArgs: Record<string, unknown>;
    if (cursor) {
      paginationArgs = { take: limit, skip: 1, cursor: { id: cursor } };
    } else {
      paginationArgs = { take: limit, skip };
    }

    const [tours, total] = await Promise.all([
      prisma.tour.findMany({
        where,
        orderBy,
        ...paginationArgs,
        select: selectObj,
      }),
      prisma.tour.count({ where }),
    ]);

    const hasMore = tours.length === limit;
    const nextCursor =
      hasMore && tours.length > 0 ? (tours[tours.length - 1] as { id: string }).id : null;

    const response = successResponse({
      tours,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        nextCursor,
        hasMore,
      },
    });
    logApiTrace(trace, {
      event: 'API_TOURS_LIST',
      statusCode: 200,
      details: {
        mode: cursor ? 'cursor' : 'page',
        limit,
        page,
        total,
        returned: tours.length,
        filters: { category, location, sort, fields },
      },
    });
    return withTraceHeaders(response, trace);
  } catch (err: unknown) {
    log('error', 'TOURS_ERROR', { details: { error: String(err) } });
    logApiTrace(trace, {
      event: 'API_TOURS_LIST',
      statusCode: 500,
      level: 'error',
      details: { error: String(err) },
    });
    return errorResponse('Internal server error', 500);
  }
}
