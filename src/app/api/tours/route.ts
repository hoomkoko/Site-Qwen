export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@/generated/prisma';
import { requireAdminCapability } from '@/lib/auth';
import {
  errorResponse,
  successResponse,
  parsePagination,
  safeJsonParse,
  safeParseDate,
  generateSlug,
  handlePrismaUniqueError,
  logApiTrace,
  startRequestTrace,
  withTraceHeaders,
} from '@/lib/api-utils';
import { createTourSchema, validateBody } from '@/lib/validations';
import { log } from '@/lib/logger';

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
  sideImages: true,
  images: true,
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
  bookingQuestions: true,
  addons: true,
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
} as const;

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
} as const;

// GET /api/tours — public list with filters, cursor & page pagination
export async function GET(req: NextRequest) {
  const trace = startRequestTrace(req, '/api/tours');
  try {
    const sp = req.nextUrl.searchParams;
    const { page, limit, skip } = parsePagination(sp);

    // Filters
    const category = sp.get('category');
    const location = sp.get('location');
    const search = sp.get('search');
    const minPrice = sp.get('minPrice');
    const maxPrice = sp.get('maxPrice');
    const minDuration = sp.get('minDuration');
    const maxDuration = sp.get('maxDuration');
    const minRating = sp.get('minRating');
    const dateFrom = sp.get('dateFrom');
    const dateTo = sp.get('dateTo');
    const sort = sp.get('sort'); // price_asc, price_desc, rating, newest, most_booked
    const fields = sp.get('fields'); // light | full
    const cursor = sp.get('cursor'); // cursor-based pagination

    const where: Record<string, unknown> = { status: 'active' };
    if (category) where.category = { slug: category };
    if (location) where.location = { slug: location };
    // Full-text search is handled separately via rawQuery below
    if (!search) {
      // non-search filters applied to standard Prisma query
    }
    if (minPrice || maxPrice) {
      where.price = {
        ...(minPrice ? { gte: parseFloat(minPrice) } : {}),
        ...(maxPrice ? { lte: parseFloat(maxPrice) } : {}),
      };
    }
    if (minDuration || maxDuration) {
      where.durationHours = {
        ...(minDuration ? { gte: parseFloat(minDuration) } : {}),
        ...(maxDuration ? { lte: parseFloat(maxDuration) } : {}),
      };
    }
    if (minRating) {
      const mr = parseFloat(minRating);
      if (!isNaN(mr) && mr >= 0 && mr <= 5) where.rating = { gte: mr };
    }
    if (dateFrom) where.endDate = { gte: new Date(dateFrom) };
    if (dateTo) where.startDate = { lte: new Date(dateTo) };

    let orderBy: Record<string, string> = { createdAt: 'desc' };
    if (sort === 'price_asc') orderBy = { price: 'asc' };
    else if (sort === 'price_desc') orderBy = { price: 'desc' };
    else if (sort === 'rating') orderBy = { rating: 'desc' };
    else if (sort === 'newest') orderBy = { createdAt: 'desc' };
    else if (sort === 'most_booked') orderBy = { reviewCount: 'desc' };

    const selectObj = fields === 'light' ? lightTourSelect : publicTourSelect;

    // When a search query is present, use PostgreSQL full-text search (tsvector + GIN index)
    if (search && search.trim().length > 0) {
      const searchTerm = search.trim();

      // Build additional filter conditions for the raw SQL
      const conditions: string[] = [`status = 'active'`];
      const sqlParams: unknown[] = [searchTerm];
      let paramIdx = 2;

      if (category) {
        conditions.push(
          `"categoryId" IN (SELECT id FROM "TourCategory" WHERE slug = $${paramIdx})`
        );
        sqlParams.push(category);
        paramIdx++;
      }
      if (location) {
        conditions.push(
          `"locationId" IN (SELECT id FROM "TourLocation" WHERE slug = $${paramIdx})`
        );
        sqlParams.push(location);
        paramIdx++;
      }
      if (minPrice) {
        conditions.push(`price >= $${paramIdx}`);
        sqlParams.push(parseFloat(minPrice));
        paramIdx++;
      }
      if (maxPrice) {
        conditions.push(`price <= $${paramIdx}`);
        sqlParams.push(parseFloat(maxPrice));
        paramIdx++;
      }

      const whereClause = conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

      // Count matching tours for pagination
      const countRows = await prisma.$queryRawUnsafe<{ count: bigint }[]>(
        `SELECT COUNT(*) as count FROM "Tour"
         WHERE search_vector @@ plainto_tsquery('simple', $1) ${whereClause}`,
        ...sqlParams
      );
      const total = Number(countRows[0]?.count ?? 0);

      // Fetch IDs ordered by relevance score
      const rawResults = await prisma.$queryRawUnsafe<{ id: string }[]>(
        `SELECT id FROM "Tour"
         WHERE search_vector @@ plainto_tsquery('simple', $1) ${whereClause}
         ORDER BY ts_rank(search_vector, plainto_tsquery('simple', $1)) DESC
         LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`,
        ...sqlParams,
        limit,
        skip
      );

      const tourIds = rawResults.map((r) => r.id);

      const tours =
        tourIds.length > 0
          ? await prisma.tour.findMany({
              where: { id: { in: tourIds } },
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

// POST /api/tours — admin only
export async function POST(req: NextRequest) {
  try {
    await requireAdminCapability('tours:write');

    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const validation = validateBody(createTourSchema, body);
    if (!validation.success) return validation.response;

    const data = validation.data;
    const slug = data.slug || generateSlug(data.title);

    const startDate = data.startDate ? safeParseDate(data.startDate) : null;
    const endDate = data.endDate ? safeParseDate(data.endDate) : null;
    if (data.startDate && !startDate) return errorResponse('Invalid startDate format', 400);
    if (data.endDate && !endDate) return errorResponse('Invalid endDate format', 400);

    const tour = await prisma.tour.create({
      data: {
        title: data.title,
        slug,
        status: data.status,
        subtitle: data.subtitle || null,
        videoUrl: data.videoUrl || null,
        verticalVideo: data.verticalVideo || null,
        description: data.description || null,
        price: data.price,
        durationText: data.durationText || null,
        durationHours: data.durationHours ?? null,
        currency: data.currency,
        capacity: data.capacity,
        mainImage: data.mainImage || null,
        sideImages: data.sideImages || [],
        images: data.images || [],
        gallery: data.gallery || [],
        badge: data.badge || null,
        highlights: data.highlights || [],
        itinerary: data.itinerary || Prisma.DbNull,
        includes: data.includes || [],
        excludes: data.excludes || [],
        pricingType: data.pricingType,
        customTag: data.customTag ?? null,
        adultPrice: data.adultPrice ?? null,
        adultDiscount: data.adultDiscount ?? null,
        childPrice: data.childPrice ?? null,
        childDiscount: data.childDiscount ?? null,
        infantPrice: data.infantPrice ?? null,
        infantDiscount: data.infantDiscount ?? null,
        basePriceDiscount: data.basePriceDiscount ?? null,
        isGroupPackage: data.isGroupPackage,
        isFeatured: data.isFeatured ?? false,
        packageTourIds: data.packageTourIds || [],
        comboDiscount: data.comboDiscount ?? null,
        otaPrice: data.otaPrice ?? null,
        importantInfo: data.importantInfo || [],
        bookingQuestions: data.bookingQuestions || Prisma.DbNull,
        addons: data.addons || Prisma.DbNull,
        guideInfo: data.guideInfo || Prisma.DbNull,
        meetingInfo: data.meetingInfo || Prisma.DbNull,
        tourContent: data.tourContent || Prisma.DbNull,
        durationParams: data.durationParams || Prisma.DbNull,
        startDate,
        endDate,
        categoryId: data.categoryId || null,
        locationId: data.locationId || null,
      },
      include: { category: true, location: true },
    });

    // Invalidate ISR cache so homepage & tour pages reflect new tour immediately
    revalidatePath('/');
    revalidatePath('/tours');

    return successResponse(tour, 201);
  } catch (err: unknown) {
    const uniqueErr = handlePrismaUniqueError(err);
    if (uniqueErr) return uniqueErr;
    if (err && typeof err === 'object' && 'status' in err) {
      const authErr = err as { message: string; status: number };
      return errorResponse(authErr.message, authErr.status);
    }
    return errorResponse('Internal server error', 500);
  }
}
