export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@/generated/prisma';
import { requireAdminCapability } from '@/lib/auth';
import {
  errorResponse,
  successResponse,
  safeJsonParse,
  safeParseDate,
  handlePrismaUniqueError,
  logAudit,
  getClientIp,
  logApiTrace,
  startRequestTrace,
  withTraceHeaders,
} from '@/lib/api-utils';
import { updateTourSchema, validateBody } from '@/lib/validations';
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
    where: { status: 'active' },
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
      where: { OR: [{ id }, { slug: id }] },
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
      reviews: tour.reviews.map(serializeReview),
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

// PUT /api/tours/[id] — admin only
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('tours:write');
    const { id } = await params;
    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const existing = await prisma.tour.findUnique({ where: { id } });
    if (!existing) return errorResponse('Tour not found', 404);

    const validation = validateBody(updateTourSchema, body);
    if (!validation.success) return validation.response;

    const data = validation.data;

    const startDate = data.startDate ? safeParseDate(data.startDate) : undefined;
    const endDate = data.endDate ? safeParseDate(data.endDate) : undefined;
    if (data.startDate && !startDate) return errorResponse('Invalid startDate format', 400);
    if (data.endDate && !endDate) return errorResponse('Invalid endDate format', 400);

    const tour = await prisma.tour.update({
      where: { id },
      data: {
        title: data.title ?? existing.title,
        slug: data.slug ?? existing.slug,
        status: data.status ?? existing.status,
        subtitle: data.subtitle !== undefined ? data.subtitle : existing.subtitle,
        videoUrl: data.videoUrl !== undefined ? data.videoUrl : existing.videoUrl,
        verticalVideo:
          data.verticalVideo !== undefined ? data.verticalVideo : existing.verticalVideo,
        description: data.description ?? existing.description,
        price: data.price !== undefined ? data.price : existing.price,
        durationText: data.durationText ?? existing.durationText,
        durationHours:
          data.durationHours !== undefined ? data.durationHours : existing.durationHours,
        currency: data.currency ?? existing.currency,
        capacity: data.capacity !== undefined ? data.capacity : existing.capacity,
        mainImage: data.mainImage ?? existing.mainImage,
        sideImages: data.sideImages ?? existing.sideImages,
        images: data.images ?? existing.images,
        gallery: data.gallery ?? existing.gallery,
        badge: data.badge ?? existing.badge,
        highlights: data.highlights ?? existing.highlights,
        itinerary: (data.itinerary ?? existing.itinerary ?? Prisma.DbNull) as Prisma.InputJsonValue,
        includes: data.includes ?? existing.includes,
        excludes: data.excludes ?? existing.excludes,
        pricingType: data.pricingType ?? existing.pricingType,
        customTag: data.customTag !== undefined ? data.customTag : existing.customTag,
        adultPrice: data.adultPrice !== undefined ? data.adultPrice : existing.adultPrice,
        adultDiscount:
          data.adultDiscount !== undefined ? data.adultDiscount : existing.adultDiscount,
        childPrice: data.childPrice !== undefined ? data.childPrice : existing.childPrice,
        childDiscount:
          data.childDiscount !== undefined ? data.childDiscount : existing.childDiscount,
        infantPrice: data.infantPrice !== undefined ? data.infantPrice : existing.infantPrice,
        infantDiscount:
          data.infantDiscount !== undefined ? data.infantDiscount : existing.infantDiscount,
        basePriceDiscount:
          data.basePriceDiscount !== undefined
            ? data.basePriceDiscount
            : existing.basePriceDiscount,
        isGroupPackage:
          data.isGroupPackage !== undefined ? data.isGroupPackage : existing.isGroupPackage,
        isFeatured: data.isFeatured !== undefined ? data.isFeatured : existing.isFeatured,
        packageTourIds:
          data.packageTourIds !== undefined ? data.packageTourIds : existing.packageTourIds,
        comboDiscount:
          data.comboDiscount !== undefined ? data.comboDiscount : existing.comboDiscount,
        otaPrice: data.otaPrice !== undefined ? data.otaPrice : existing.otaPrice,
        importantInfo:
          data.importantInfo !== undefined ? data.importantInfo : existing.importantInfo,
        bookingQuestions: (data.bookingQuestions ??
          existing.bookingQuestions ??
          Prisma.DbNull) as Prisma.InputJsonValue,
        addons: (data.addons ?? existing.addons ?? Prisma.DbNull) as Prisma.InputJsonValue,
        guideInfo: (data.guideInfo ?? existing.guideInfo ?? Prisma.DbNull) as Prisma.InputJsonValue,
        meetingInfo: (data.meetingInfo ??
          existing.meetingInfo ??
          Prisma.DbNull) as Prisma.InputJsonValue,
        tourContent: (data.tourContent ??
          existing.tourContent ??
          Prisma.DbNull) as Prisma.InputJsonValue,
        durationParams: (data.durationParams ??
          existing.durationParams ??
          Prisma.DbNull) as Prisma.InputJsonValue,
        startDate: startDate !== undefined ? startDate : existing.startDate,
        endDate: endDate !== undefined ? endDate : existing.endDate,
        categoryId: data.categoryId ?? existing.categoryId,
        locationId: data.locationId ?? existing.locationId,
      },
      include: { category: true, location: true },
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'UPDATE_TOUR',
      targetType: 'Tour',
      targetId: id,
      ip: getClientIp(req),
    });
    log('info', 'ADMIN_ACTION', {
      userId: admin.id,
      ip: getClientIp(req),
      details: { action: 'UPDATE_TOUR', targetId: id },
    });

    // Invalidate ISR cache so homepage & tour pages reflect changes immediately
    revalidatePath('/');
    revalidatePath('/tours');
    revalidatePath(`/tours/${tour.slug}`);

    return successResponse(tour);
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

// DELETE /api/tours/[id] — admin only
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('tours:write');
    const { id } = await params;

    const existing = await prisma.tour.findUnique({ where: { id } });
    if (!existing) return errorResponse('Tour not found', 404);

    await prisma.tour.delete({ where: { id } });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'DELETE_TOUR',
      targetType: 'Tour',
      targetId: id,
      metadata: { title: existing.title },
      ip: getClientIp(req),
    });
    log('info', 'ADMIN_ACTION', {
      userId: admin.id,
      ip: getClientIp(req),
      details: { action: 'DELETE_TOUR', targetId: id, title: existing.title },
    });

    revalidatePath('/');
    revalidatePath('/tours');

    return successResponse({ message: 'Tour deleted' });
  } catch (err: unknown) {
    if (err && typeof err === 'object' && 'status' in err) {
      const authErr = err as { message: string; status: number };
      return errorResponse(authErr.message, authErr.status);
    }
    return errorResponse('Internal server error', 500);
  }
}
