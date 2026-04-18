export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { Prisma } from '@/generated/prisma';

import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  getClientIp,
  handlePrismaUniqueError,
  logAudit,
  safeJsonParse,
  safeParseDate,
  successResponse,
} from '@/lib/api-utils';
import { updateTourSchema, validateBody } from '@/lib/validations';
import { serializeReview } from '@/lib/reviews';
import { sanitizeTourGalleryMediaSnapshot } from '@/lib/gallery-backed-assets';
import {
  catalogDraftWorkspaceStatuses,
  createCatalogEntityVersion,
  getLatestCatalogEntityVersion,
  isDraftWorkspaceVersionStatus,
  listCatalogEntityVersions,
} from '@/features/admin/catalog/lib/catalog-version-store';

const adminTourDetailSelect = {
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
    orderBy: [{ isDefault: 'desc' }, { isPopular: 'desc' }, { sortOrder: 'asc' }],
  },
  reviews: {
    include: {
      user: { select: { id: true, name: true, image: true } },
      ratings: true,
      photos: { orderBy: { uploadedAt: 'asc' } },
    },
    orderBy: [{ verified: 'desc' }, { createdAt: 'desc' }],
  },
} satisfies Prisma.TourSelect;

type Params = { params: Promise<{ id: string }> };

function mapTourStatusToVersionStatus(status?: string | null) {
  switch ((status ?? '').toLowerCase()) {
    case 'inactive':
      return 'archived' as const;
    default:
      return 'draft' as const;
  }
}

// GET /api/admin/tours/[id]
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    await requireAdminCapability('tours:read');
    const { id } = await params;

    const tour = await prisma.tour.findUnique({
      where: { id },
      select: adminTourDetailSelect,
    });

    if (!tour) {
      return errorResponse('Tour not found', 404);
    }

    const versions = await listCatalogEntityVersions({
      entityType: 'Tour',
      entityId: id,
      includeChildren: true,
      limit: 12,
    });

    const latestTourDraft = versions.find(
      (version) => version.entityType === 'Tour' && isDraftWorkspaceVersionStatus(version.status)
    );

    const latestOptionDraftById = new Map<string, Record<string, unknown>>();
    versions.forEach((version) => {
      if (
        version.entityType !== 'TourOption' ||
        (!isDraftWorkspaceVersionStatus(version.status) && version.status !== 'archived')
      ) {
        return;
      }

      if (!latestOptionDraftById.has(version.entityId)) {
        latestOptionDraftById.set(
          version.entityId,
          version.snapshot as unknown as Record<string, unknown>
        );
      }
    });

    const mergedOptions = tour.tourOptions.map((option) => {
      const draft = latestOptionDraftById.get(option.id);
      return draft ? { ...option, ...draft, id: option.id, tourId: option.tourId } : option;
    });

    const mergedTour = latestTourDraft
      ? {
          ...tour,
          ...(latestTourDraft.snapshot as unknown as Record<string, unknown>),
          id: tour.id,
          category: tour.category,
          location: tour.location,
          cancellationPolicy: tour.cancellationPolicy,
        }
      : tour;

    const sanitizedTour = await sanitizeTourGalleryMediaSnapshot(prisma, mergedTour);

    return successResponse({
      ...sanitizedTour,
      tourOptions: mergedOptions,
      reviews: await Promise.all(tour.reviews.map((review) => serializeReview(review))),
      versions,
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}

// PUT /api/admin/tours/[id]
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

    const latestDraftVersion = await getLatestCatalogEntityVersion({
      entityType: 'Tour',
      entityId: id,
      statuses: catalogDraftWorkspaceStatuses,
    });

    const baseSnapshot = {
      ...(latestDraftVersion?.snapshot as Record<string, unknown> | undefined),
      ...existing,
      id,
    };

    const result = await prisma.$transaction(async (tx) => {
      const tourSnapshot = await sanitizeTourGalleryMediaSnapshot(tx, {
        ...baseSnapshot,
        title: data.title ?? baseSnapshot.title ?? existing.title,
        slug: data.slug ?? baseSnapshot.slug ?? existing.slug,
        status: data.status ?? baseSnapshot.status ?? existing.status,
        subtitle: data.subtitle !== undefined ? data.subtitle : baseSnapshot.subtitle,
        videoUrl: data.videoUrl !== undefined ? data.videoUrl : baseSnapshot.videoUrl,
        verticalVideo:
          data.verticalVideo !== undefined ? data.verticalVideo : baseSnapshot.verticalVideo,
        description: data.description ?? baseSnapshot.description ?? existing.description,
        price: data.price !== undefined ? data.price : baseSnapshot.price,
        durationText: data.durationText ?? baseSnapshot.durationText,
        durationHours:
          data.durationHours !== undefined ? data.durationHours : baseSnapshot.durationHours,
        currency: data.currency ?? baseSnapshot.currency ?? existing.currency,
        capacity: data.capacity !== undefined ? data.capacity : baseSnapshot.capacity,
        mainImage: data.mainImage ?? baseSnapshot.mainImage,
        sideImages: data.sideImages ?? baseSnapshot.sideImages,
        images: data.images ?? baseSnapshot.images,
        gallery: data.gallery ?? baseSnapshot.gallery,
        badge: data.badge ?? baseSnapshot.badge,
        highlights: data.highlights ?? baseSnapshot.highlights,
        itinerary: data.itinerary ?? baseSnapshot.itinerary ?? null,
        includes: data.includes ?? baseSnapshot.includes,
        excludes: data.excludes ?? baseSnapshot.excludes,
        pricingType: data.pricingType ?? baseSnapshot.pricingType,
        customTag: data.customTag !== undefined ? data.customTag : baseSnapshot.customTag,
        adultPrice: data.adultPrice !== undefined ? data.adultPrice : baseSnapshot.adultPrice,
        adultDiscount:
          data.adultDiscount !== undefined ? data.adultDiscount : baseSnapshot.adultDiscount,
        childPrice: data.childPrice !== undefined ? data.childPrice : baseSnapshot.childPrice,
        childDiscount:
          data.childDiscount !== undefined ? data.childDiscount : baseSnapshot.childDiscount,
        infantPrice: data.infantPrice !== undefined ? data.infantPrice : baseSnapshot.infantPrice,
        infantDiscount:
          data.infantDiscount !== undefined ? data.infantDiscount : baseSnapshot.infantDiscount,
        basePriceDiscount:
          data.basePriceDiscount !== undefined
            ? data.basePriceDiscount
            : baseSnapshot.basePriceDiscount,
        isGroupPackage:
          data.isGroupPackage !== undefined ? data.isGroupPackage : baseSnapshot.isGroupPackage,
        isFeatured: data.isFeatured !== undefined ? data.isFeatured : baseSnapshot.isFeatured,
        packageTourIds:
          data.packageTourIds !== undefined ? data.packageTourIds : baseSnapshot.packageTourIds,
        comboDiscount:
          data.comboDiscount !== undefined ? data.comboDiscount : baseSnapshot.comboDiscount,
        otaPrice: data.otaPrice !== undefined ? data.otaPrice : baseSnapshot.otaPrice,
        importantInfo:
          data.importantInfo !== undefined ? data.importantInfo : baseSnapshot.importantInfo,
        bookingQuestions:
          data.bookingQuestions !== undefined
            ? data.bookingQuestions
            : (baseSnapshot.bookingQuestions ?? null),
        addons: data.addons !== undefined ? data.addons : (baseSnapshot.addons ?? null),
        guideInfo: data.guideInfo !== undefined ? data.guideInfo : (baseSnapshot.guideInfo ?? null),
        meetingInfo:
          data.meetingInfo !== undefined ? data.meetingInfo : (baseSnapshot.meetingInfo ?? null),
        tourContent:
          data.tourContent !== undefined ? data.tourContent : (baseSnapshot.tourContent ?? null),
        durationParams:
          data.durationParams !== undefined
            ? data.durationParams
            : (baseSnapshot.durationParams ?? null),
        startDate:
          startDate !== undefined
            ? startDate
              ? startDate.toISOString()
              : null
            : baseSnapshot.startDate,
        endDate:
          endDate !== undefined ? (endDate ? endDate.toISOString() : null) : baseSnapshot.endDate,
        categoryId: data.categoryId ?? baseSnapshot.categoryId ?? existing.categoryId,
        locationId: data.locationId ?? baseSnapshot.locationId ?? existing.locationId,
      });

      const version = await createCatalogEntityVersion({
        tx,
        entityType: 'Tour',
        entityId: id,
        snapshot: tourSnapshot,
        before: latestDraftVersion?.snapshot ?? existing,
        status: mapTourStatusToVersionStatus(
          typeof tourSnapshot.status === 'string' ? tourSnapshot.status : null
        ),
        createdById: admin.id,
        createdByEmail: admin.email,
      });

      return { tour: tourSnapshot, version };
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'UPDATE_TOUR',
      targetType: 'Tour',
      targetId: id,
      metadata: {
        before: existing,
        after: result.tour,
        version: result.version,
        summary: result.version.diffSummary,
      },
      ip: getClientIp(req),
    });

    revalidatePath('/');
    revalidatePath('/tours');
    if (typeof result.tour.slug === 'string' && result.tour.slug.length > 0) {
      revalidatePath(`/tours/${result.tour.slug}`);
    }

    return successResponse(result.tour);
  } catch (err: unknown) {
    const uniqueErr = handlePrismaUniqueError(err);
    if (uniqueErr) return uniqueErr;
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }
    return errorResponse('Internal server error', 500);
  }
}

// DELETE /api/admin/tours/[id]
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('tours:write');
    const { id } = await params;

    const existing = await prisma.tour.findUnique({ where: { id } });
    if (!existing) return errorResponse('Tour not found', 404);

    const version = await prisma.$transaction(async (tx) => {
      const archivedVersion = await createCatalogEntityVersion({
        tx,
        entityType: 'Tour',
        entityId: id,
        snapshot: existing,
        before: existing,
        status: 'archived',
        changeNote: 'Tour deleted from live catalog.',
        createdById: admin.id,
        createdByEmail: admin.email,
      });

      await tx.tour.delete({ where: { id } });
      return archivedVersion;
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'DELETE_TOUR',
      targetType: 'Tour',
      targetId: id,
      metadata: {
        before: existing,
        version,
      },
      ip: getClientIp(req),
    });

    revalidatePath('/');
    revalidatePath('/tours');

    return successResponse({ message: 'Tour deleted' });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }
    return errorResponse('Internal server error', 500);
  }
}
