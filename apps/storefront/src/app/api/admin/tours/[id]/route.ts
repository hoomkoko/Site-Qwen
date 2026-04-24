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

function toJsonField(value: unknown) {
  return value === null || value === undefined ? Prisma.DbNull : (value as Prisma.InputJsonValue);
}

function toStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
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
    const sanitizedTourRecord = sanitizedTour as unknown as { destinationId?: unknown };
    const hasSnapshotDestinationId = Object.prototype.hasOwnProperty.call(
      sanitizedTourRecord,
      'destinationId'
    );
    const destinationId = hasSnapshotDestinationId
      ? typeof sanitizedTourRecord.destinationId === 'string'
        ? sanitizedTourRecord.destinationId
        : null
      : getTourContentDestinationId(sanitizedTour.tourContent);

    return successResponse({
      ...sanitizedTour,
      destinationId,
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
      ...existing,
      ...(latestDraftVersion?.snapshot as Record<string, unknown> | undefined),
      id,
    };

    const result = await prisma.$transaction(async (tx) => {
      const destinationIdProvided = Object.prototype.hasOwnProperty.call(body, 'destinationId');
      const nextTourContent = mergeDestinationIntoTourContent(
        data.tourContent !== undefined ? data.tourContent : (baseSnapshot.tourContent ?? null),
        data.destinationId,
        destinationIdProvided
      );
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
        tourContent: nextTourContent,
        destinationId: destinationIdProvided
          ? (data.destinationId ?? null)
          : getTourContentDestinationId(nextTourContent),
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

      const liveTour = await tx.tour.update({
        where: { id },
        data: {
          title: typeof tourSnapshot.title === 'string' ? tourSnapshot.title : existing.title,
          slug: typeof tourSnapshot.slug === 'string' ? tourSnapshot.slug : null,
          status: typeof tourSnapshot.status === 'string' ? tourSnapshot.status : existing.status,
          subtitle: typeof tourSnapshot.subtitle === 'string' ? tourSnapshot.subtitle : null,
          videoUrl: typeof tourSnapshot.videoUrl === 'string' ? tourSnapshot.videoUrl : null,
          verticalVideo:
            typeof tourSnapshot.verticalVideo === 'string' ? tourSnapshot.verticalVideo : null,
          description:
            typeof tourSnapshot.description === 'string' ? tourSnapshot.description : null,
          price: typeof tourSnapshot.price === 'number' ? tourSnapshot.price : existing.price,
          durationText:
            typeof tourSnapshot.durationText === 'string' ? tourSnapshot.durationText : null,
          durationHours:
            typeof tourSnapshot.durationHours === 'number' ? tourSnapshot.durationHours : null,
          currency:
            typeof tourSnapshot.currency === 'string' ? tourSnapshot.currency : existing.currency,
          capacity:
            typeof tourSnapshot.capacity === 'number' ? tourSnapshot.capacity : existing.capacity,
          mainImage: typeof tourSnapshot.mainImage === 'string' ? tourSnapshot.mainImage : null,
          sideImages: toStringArray(tourSnapshot.sideImages),
          images: toStringArray(tourSnapshot.images),
          gallery: toStringArray(tourSnapshot.gallery),
          badge: typeof tourSnapshot.badge === 'string' ? tourSnapshot.badge : null,
          highlights: toStringArray(tourSnapshot.highlights),
          itinerary: toJsonField(tourSnapshot.itinerary),
          includes: toStringArray(tourSnapshot.includes),
          excludes: toStringArray(tourSnapshot.excludes),
          pricingType:
            typeof tourSnapshot.pricingType === 'string' ? tourSnapshot.pricingType : null,
          customTag: typeof tourSnapshot.customTag === 'string' ? tourSnapshot.customTag : null,
          adultPrice: typeof tourSnapshot.adultPrice === 'number' ? tourSnapshot.adultPrice : null,
          adultDiscount:
            typeof tourSnapshot.adultDiscount === 'number' ? tourSnapshot.adultDiscount : null,
          childPrice: typeof tourSnapshot.childPrice === 'number' ? tourSnapshot.childPrice : null,
          childDiscount:
            typeof tourSnapshot.childDiscount === 'number' ? tourSnapshot.childDiscount : null,
          infantPrice:
            typeof tourSnapshot.infantPrice === 'number' ? tourSnapshot.infantPrice : null,
          infantDiscount:
            typeof tourSnapshot.infantDiscount === 'number' ? tourSnapshot.infantDiscount : null,
          basePriceDiscount:
            typeof tourSnapshot.basePriceDiscount === 'number'
              ? tourSnapshot.basePriceDiscount
              : null,
          isGroupPackage: Boolean(tourSnapshot.isGroupPackage),
          isFeatured: Boolean(tourSnapshot.isFeatured),
          packageTourIds: toStringArray(tourSnapshot.packageTourIds),
          comboDiscount:
            typeof tourSnapshot.comboDiscount === 'number' ? tourSnapshot.comboDiscount : null,
          otaPrice: typeof tourSnapshot.otaPrice === 'number' ? tourSnapshot.otaPrice : null,
          importantInfo: toStringArray(tourSnapshot.importantInfo),
          bookingQuestions: toJsonField(tourSnapshot.bookingQuestions),
          addons: toJsonField(tourSnapshot.addons),
          guideInfo: toJsonField(tourSnapshot.guideInfo),
          meetingInfo: toJsonField(tourSnapshot.meetingInfo),
          tourContent: toJsonField(tourSnapshot.tourContent),
          durationParams: toJsonField(tourSnapshot.durationParams),
          startDate:
            typeof tourSnapshot.startDate === 'string' || tourSnapshot.startDate === null
              ? tourSnapshot.startDate
              : null,
          endDate:
            typeof tourSnapshot.endDate === 'string' || tourSnapshot.endDate === null
              ? tourSnapshot.endDate
              : null,
          categoryId: typeof tourSnapshot.categoryId === 'string' ? tourSnapshot.categoryId : null,
          locationId: typeof tourSnapshot.locationId === 'string' ? tourSnapshot.locationId : null,
        },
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

      return { tour: liveTour, version, snapshot: tourSnapshot };
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'UPDATE_TOUR',
      targetType: 'Tour',
      targetId: id,
      metadata: {
        before: existing,
        after: result.snapshot,
        version: result.version,
        summary: result.version.diffSummary,
      },
      ip: getClientIp(req),
    });

    revalidatePath('/');
    revalidatePath('/tours');
    if (typeof existing.slug === 'string' && existing.slug.length > 0) {
      revalidatePath(`/tours/${existing.slug}`);
    }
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
