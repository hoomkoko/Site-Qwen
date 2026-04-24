export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@/generated/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import { superAdminOptionStudioCreateSchema } from '@sealand/validation';
import {
  errorResponse,
  successResponse,
  safeJsonParse,
  logAudit,
  getClientIp,
} from '@/lib/api-utils';
import { revalidateTourPublicSurfaces } from '@/lib/catalog-cache';
import { mergeCanonicalOptionContent, toJsonField } from '@/lib/canonical-tour-option';
import { upsertLiveTourOptionFromSnapshot } from '@/features/admin/catalog/lib/catalog-release-engine';
import {
  catalogDraftWorkspaceStatuses,
  createCatalogEntityVersion,
} from '@/features/admin/catalog/lib/catalog-version-store';

type Params = { params: Promise<{ id: string }> };

// GET /api/admin/tours/[id]/options
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    await requireAdminCapability('tours:read');
    const { id: tourId } = await params;

    const tour = await prisma.tour.findUnique({ where: { id: tourId }, select: { id: true } });
    if (!tour) return errorResponse('Tour not found', 404);

    const options = await prisma.tourOption.findMany({
      where: { tourId },
      orderBy: [{ isDefault: 'desc' }, { sortOrder: 'asc' }],
    });

    if (!options.length) {
      return successResponse(options);
    }

    const draftVersions = await prisma.catalogEntityVersion.findMany({
      where: {
        entityType: 'TourOption',
        entityId: { in: options.map((option) => option.id) },
        status: { in: [...catalogDraftWorkspaceStatuses, 'archived'] },
      },
      orderBy: [{ createdAt: 'desc' }, { versionNumber: 'desc' }],
    });

    const draftByOptionId = new Map<string, Record<string, unknown>>();
    for (const version of draftVersions) {
      if (!draftByOptionId.has(version.entityId)) {
        draftByOptionId.set(version.entityId, version.snapshot as Record<string, unknown>);
      }
    }

    const mergedOptions = options
      .map((option) => {
        const draft = draftByOptionId.get(option.id);
        return draft ? { ...option, ...draft, id: option.id, tourId: option.tourId } : option;
      })
      .sort((a, b) => {
        if (a.isDefault && !b.isDefault) return -1;
        if (!a.isDefault && b.isDefault) return 1;
        return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
      });

    return successResponse(mergedOptions);
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// POST /api/admin/tours/[id]/options
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('tours:write');
    const { id: tourId } = await params;

    const tour = await prisma.tour.findUnique({ where: { id: tourId }, select: { id: true } });
    if (!tour) return errorResponse('Tour not found', 404);

    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const parsed = superAdminOptionStudioCreateSchema.safeParse({ tourId, ...body });
    if (!parsed.success) {
      const msg = parsed.error.issues.map((i) => i.message).join(', ');
      return errorResponse(msg, 400);
    }

    const optionsCount = await prisma.tourOption.count({ where: { tourId } });
    const nextData = {
      ...parsed.data,
      sortOrder: parsed.data.sortOrder ?? optionsCount,
      isDefault: parsed.data.isDefault || optionsCount === 0,
    };
    const optionalOptionFields = nextData as typeof nextData & {
      summaryBullets?: string[];
      availabilityNote?: string | null;
    };
    const optionContent = mergeCanonicalOptionContent(
      nextData.optionContent,
      nextData,
      body as Record<string, unknown>
    );

    const result = await prisma.$transaction(async (tx) => {
      const option = await tx.tourOption.create({
        data: {
          tourId,
          title: nextData.title,
          description: nextData.description,
          price: nextData.price,
          childPrice: nextData.childPrice,
          originalPrice: nextData.originalPrice,
          discountPct: nextData.discountPct,
          pricingType: nextData.pricingType,
          isPopular: nextData.isPopular,
          isDefault: nextData.isDefault,
          greetingLang: nextData.greetingLang,
          meetingPoint: nextData.meetingPoint,
          cancellationHrs: nextData.cancellationHrs,
          reserveNowPay: nextData.reserveNowPay,
          sortOrder: nextData.sortOrder,
          status: 'draft',
          languages: nextData.languages,
          timeSlots: nextData.timeSlots,
          summaryBullets: optionalOptionFields.summaryBullets ?? [],
          availabilityNote: optionalOptionFields.availabilityNote ?? null,
          meetingOverride:
            nextData.meetingOverride === undefined
              ? Prisma.DbNull
              : toJsonField(nextData.meetingOverride),
          pricingTiers:
            nextData.pricingTiers.length > 0 ? toJsonField(nextData.pricingTiers) : Prisma.DbNull,
          scheduleRules:
            nextData.scheduleRules === undefined
              ? Prisma.DbNull
              : toJsonField(nextData.scheduleRules),
          capacityRules:
            nextData.capacityRules === undefined
              ? Prisma.DbNull
              : toJsonField(nextData.capacityRules),
          policyOverrides:
            nextData.policyOverrides === undefined
              ? Prisma.DbNull
              : toJsonField(nextData.policyOverrides),
          optionContent: toJsonField(optionContent),
        },
      });

      const optionSnapshot = {
        ...option,
        status: nextData.status,
        infantPrice: nextData.infantPrice ?? null,
        ageRangeIds: nextData.ageRangeIds,
        travelerTypePricing: nextData.travelerTypePricing,
        childMustBeWithAdult: nextData.childMustBeWithAdult,
        pricingDateBlocks: nextData.pricingDateBlocks,
        addons: nextData.addons,
        requiredQuestions: nextData.requiredQuestions,
        conditionalQuestions: nextData.conditionalQuestions,
        optionContent,
      };

      const version = await createCatalogEntityVersion({
        tx,
        entityType: 'TourOption',
        entityId: option.id,
        parentEntityType: 'Tour',
        parentEntityId: tourId,
        snapshot: optionSnapshot,
        status: nextData.status === 'inactive' ? 'archived' : 'draft',
        createdById: admin.id,
        createdByEmail: admin.email,
      });

      const liveOption = await upsertLiveTourOptionFromSnapshot({
        tx,
        tourId,
        optionId: option.id,
        snapshot: optionSnapshot,
      });

      return { option: optionSnapshot, version, liveOption };
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'CREATE_TOUR_OPTION',
      targetType: 'TourOption',
      targetId: result.option.id,
      metadata: {
        tourId,
        after: result.option,
        title: nextData.title,
        isDefault: nextData.isDefault,
        version: result.version,
      },
      ip: getClientIp(req),
    });

    await revalidateTourPublicSurfaces(tourId);

    return successResponse(result.option, 201);
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
