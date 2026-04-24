export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';

import { prisma } from '@/lib/prisma';
import { Prisma } from '@/generated/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  generateSlug,
  getClientIp,
  handlePrismaUniqueError,
  logAudit,
  parsePagination,
  safeJsonParse,
  safeParseDate,
  successResponse,
} from '@/lib/api-utils';
import { createTourSchema, validateBody } from '@/lib/validations';
import {
  catalogDraftWorkspaceStatuses,
  createCatalogEntityVersion,
} from '@/features/admin/catalog/lib/catalog-version-store';
import { sanitizeTourGalleryMediaSnapshot } from '@/lib/gallery-backed-assets';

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

function asJsonObject(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function getTourContentDestinationId(value: unknown) {
  const tourContent = asJsonObject(value);
  const taxonomy = asJsonObject(tourContent.taxonomy);
  return typeof taxonomy.destinationId === 'string' ? taxonomy.destinationId : null;
}

function mergeDestinationIntoTourContent(
  tourContent: unknown,
  destinationId: string | null | undefined,
  shouldApplyDestination: boolean
) {
  if (!shouldApplyDestination) {
    return tourContent ?? null;
  }

  const content = asJsonObject(tourContent);
  const taxonomy = asJsonObject(content.taxonomy);

  return {
    ...content,
    taxonomy: {
      ...taxonomy,
      destinationId: destinationId || null,
    },
  };
}

function mergeTourSnapshotForAdminList<
  T extends {
    id: string;
    status?: string | null;
    tourContent?: unknown;
    category: unknown;
    location: unknown;
    tourOptions: unknown;
    _count: unknown;
  },
>(tour: T, draftSnapshot?: Record<string, unknown>) {
  if (!draftSnapshot) {
    return {
      ...tour,
      destinationId: getTourContentDestinationId(tour.tourContent),
    };
  }

  const liveTourContent = asJsonObject(tour.tourContent);
  const liveAdmin = asJsonObject(liveTourContent.admin);
  const draftTourContent = asJsonObject(draftSnapshot.tourContent);
  const draftAdmin = asJsonObject(draftTourContent.admin);
  const draftHasDestinationId = Object.prototype.hasOwnProperty.call(
    draftSnapshot,
    'destinationId'
  );
  const destinationId = draftHasDestinationId
    ? typeof draftSnapshot.destinationId === 'string'
      ? draftSnapshot.destinationId
      : null
    : getTourContentDestinationId(draftSnapshot.tourContent ?? tour.tourContent);
  const liveTrashedAt =
    typeof liveAdmin.trashedAt === 'string' && liveAdmin.trashedAt.trim().length > 0
      ? liveAdmin.trashedAt
      : null;

  return {
    ...tour,
    ...draftSnapshot,
    id: tour.id,
    status:
      liveTrashedAt || tour.status === 'inactive'
        ? tour.status
        : (draftSnapshot.status ?? tour.status),
    destinationId,
    tourContent: {
      ...liveTourContent,
      ...draftTourContent,
      admin: {
        ...liveAdmin,
        ...draftAdmin,
        ...(liveTrashedAt ? { trashedAt: liveTrashedAt, visibilityOverride: 'hidden' } : {}),
      },
    },
    category: tour.category,
    location: tour.location,
    tourOptions: tour.tourOptions,
    _count: tour._count,
  };
}

export async function GET(req: NextRequest) {
  try {
    await requireAdminCapability('tours:read');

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
          tourOptions: {
            select: {
              id: true,
              title: true,
              status: true,
              price: true,
              childPrice: true,
              originalPrice: true,
              pricingType: true,
              updatedAt: true,
            },
            orderBy: [{ isDefault: 'desc' }, { sortOrder: 'asc' }],
          },
          _count: { select: { bookings: true, reviews: true, wishlist: true, tourOptions: true } },
        },
      }),
      prisma.tour.count({ where }),
    ]);

    const latestDraftByTourId = new Map<string, Record<string, unknown>>();

    if (tours.length) {
      const draftVersions = await prisma.catalogEntityVersion.findMany({
        where: {
          entityType: 'Tour',
          entityId: { in: tours.map((tour) => tour.id) },
          status: { in: [...catalogDraftWorkspaceStatuses] },
        },
        orderBy: [{ createdAt: 'desc' }, { versionNumber: 'desc' }],
      });

      for (const version of draftVersions) {
        if (!latestDraftByTourId.has(version.entityId)) {
          latestDraftByTourId.set(version.entityId, version.snapshot as Record<string, unknown>);
        }
      }
    }

    const enrichedTours = await Promise.all(
      tours.map(async (tour) => {
        const draftSnapshot = latestDraftByTourId.get(tour.id);
        const mergedTour = mergeTourSnapshotForAdminList(tour, draftSnapshot);

        const sanitizedTour = await sanitizeTourGalleryMediaSnapshot(prisma, mergedTour);
        const completeness = getCompletenessMeta(sanitizedTour);

        return {
          ...sanitizedTour,
          completeness,
        };
      })
    );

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

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminCapability('tours:write');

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

    const result = await prisma.$transaction(async (tx) => {
      const sanitizedMedia = await sanitizeTourGalleryMediaSnapshot(tx, {
        mainImage: data.mainImage || null,
        sideImages: data.sideImages || [],
        images: data.images || [],
        gallery: data.gallery || [],
      });
      const destinationIdProvided = Object.prototype.hasOwnProperty.call(body, 'destinationId');
      const tourContent = mergeDestinationIntoTourContent(
        data.tourContent,
        data.destinationId,
        destinationIdProvided
      );

      const tour = await tx.tour.create({
        data: {
          title: data.title,
          slug,
          status: 'draft',
          subtitle: data.subtitle || null,
          videoUrl: data.videoUrl || null,
          verticalVideo: data.verticalVideo || null,
          description: data.description || null,
          price: data.price,
          durationText: data.durationText || null,
          durationHours: data.durationHours ?? null,
          currency: data.currency,
          capacity: data.capacity,
          mainImage: sanitizedMedia.mainImage as string | null,
          sideImages: sanitizedMedia.sideImages as string[],
          images: sanitizedMedia.images as string[],
          gallery: sanitizedMedia.gallery as string[],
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
          tourContent: tourContent || Prisma.DbNull,
          durationParams: data.durationParams || Prisma.DbNull,
          startDate,
          endDate,
          categoryId: data.categoryId || null,
          locationId: data.locationId || null,
        },
        include: { category: true, location: true },
      });

      const version = await createCatalogEntityVersion({
        tx,
        entityType: 'Tour',
        entityId: tour.id,
        snapshot: {
          ...tour,
          destinationId: destinationIdProvided
            ? (data.destinationId ?? null)
            : getTourContentDestinationId(tourContent),
          tourContent,
        },
        status: data.status === 'inactive' ? 'archived' : 'draft',
        createdById: admin.id,
        createdByEmail: admin.email,
      });

      return { tour, version };
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'CREATE_TOUR',
      targetType: 'Tour',
      targetId: result.tour.id,
      metadata: {
        after: result.tour,
        version: result.version,
        summary: result.version.diffSummary,
      },
      ip: getClientIp(req),
    });

    revalidatePath('/');
    revalidatePath('/tours');

    return successResponse(result.tour, 201);
  } catch (err: unknown) {
    const uniqueErr = handlePrismaUniqueError(err);
    if (uniqueErr) return uniqueErr;
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }
    return errorResponse('Internal server error', 500);
  }
}
