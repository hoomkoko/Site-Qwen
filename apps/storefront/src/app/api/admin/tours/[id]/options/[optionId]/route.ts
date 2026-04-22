export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  successResponse,
  safeJsonParse,
  logAudit,
  getClientIp,
} from '@/lib/api-utils';
import { updateTourOptionSchema } from '@/features/admin/tour-options/lib/tour-option-schema';
import {
  catalogDraftWorkspaceStatuses,
  createCatalogEntityVersion,
  getLatestCatalogEntityVersion,
} from '@/features/admin/catalog/lib/catalog-version-store';

type Params = { params: Promise<{ id: string; optionId: string }> };

// GET /api/admin/tours/[id]/options/[optionId]
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    await requireAdminCapability('tours:read');
    const { id: tourId, optionId } = await params;

    const option = await prisma.tourOption.findFirst({
      where: { id: optionId, tourId },
    });
    if (!option) return errorResponse('Option not found', 404);

    const draftVersion = await getLatestCatalogEntityVersion({
      entityType: 'TourOption',
      entityId: optionId,
      statuses: [...catalogDraftWorkspaceStatuses, 'archived'],
    });

    const merged = draftVersion?.snapshot
      ? { ...option, ...(draftVersion.snapshot as Record<string, unknown>), id: option.id, tourId }
      : option;

    return successResponse(merged);
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// PUT /api/admin/tours/[id]/options/[optionId]
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('tours:write');
    const { id: tourId, optionId } = await params;

    const existing = await prisma.tourOption.findFirst({
      where: { id: optionId, tourId },
    });
    if (!existing) return errorResponse('Option not found', 404);

    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const parsed = updateTourOptionSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.issues.map((i) => i.message).join(', ');
      return errorResponse(msg, 400);
    }
    const latestDraftVersion = await getLatestCatalogEntityVersion({
      entityType: 'TourOption',
      entityId: optionId,
      statuses: [...catalogDraftWorkspaceStatuses, 'archived'],
    });

    const result = await prisma.$transaction(async (tx) => {
      const baseSnapshot = {
        ...existing,
        ...(latestDraftVersion?.snapshot as Record<string, unknown> | undefined),
        id: optionId,
        tourId,
      };

      const updated = {
        ...baseSnapshot,
        title: parsed.data.title ?? baseSnapshot.title ?? existing.title,
        description:
          parsed.data.description !== undefined
            ? parsed.data.description
            : baseSnapshot.description,
        status: parsed.data.status ?? baseSnapshot.status ?? existing.status,
        price: parsed.data.price ?? baseSnapshot.price ?? existing.price,
        childPrice:
          parsed.data.childPrice !== undefined ? parsed.data.childPrice : baseSnapshot.childPrice,
        originalPrice:
          parsed.data.originalPrice !== undefined
            ? parsed.data.originalPrice
            : baseSnapshot.originalPrice,
        discountPct:
          parsed.data.discountPct !== undefined
            ? parsed.data.discountPct
            : baseSnapshot.discountPct,
        pricingType:
          parsed.data.pricingType !== undefined
            ? parsed.data.pricingType
            : baseSnapshot.pricingType,
        isDefault:
          parsed.data.isDefault !== undefined ? parsed.data.isDefault : baseSnapshot.isDefault,
        isPopular:
          parsed.data.isPopular !== undefined ? parsed.data.isPopular : baseSnapshot.isPopular,
        greetingLang:
          parsed.data.greetingLang !== undefined
            ? parsed.data.greetingLang
            : baseSnapshot.greetingLang,
        reserveNowPay:
          parsed.data.reserveNowPay !== undefined
            ? parsed.data.reserveNowPay
            : baseSnapshot.reserveNowPay,
        meetingPoint:
          parsed.data.meetingPoint !== undefined
            ? parsed.data.meetingPoint
            : baseSnapshot.meetingPoint,
        cancellationHrs:
          parsed.data.cancellationHrs !== undefined
            ? parsed.data.cancellationHrs
            : baseSnapshot.cancellationHrs,
        sortOrder:
          parsed.data.sortOrder !== undefined ? parsed.data.sortOrder : baseSnapshot.sortOrder,
        languages: parsed.data.languages ?? baseSnapshot.languages ?? existing.languages,
        timeSlots: parsed.data.timeSlots ?? baseSnapshot.timeSlots ?? existing.timeSlots,
        summaryBullets:
          parsed.data.summaryBullets ?? baseSnapshot.summaryBullets ?? existing.summaryBullets,
        availabilityNote:
          parsed.data.availabilityNote !== undefined
            ? parsed.data.availabilityNote
            : baseSnapshot.availabilityNote,
        meetingOverride:
          parsed.data.meetingOverride !== undefined
            ? parsed.data.meetingOverride
            : (baseSnapshot.meetingOverride ?? null),
        pricingTiers:
          parsed.data.pricingTiers !== undefined
            ? parsed.data.pricingTiers
            : (baseSnapshot.pricingTiers ?? null),
        scheduleRules:
          parsed.data.scheduleRules !== undefined
            ? parsed.data.scheduleRules
            : (baseSnapshot.scheduleRules ?? null),
        capacityRules:
          parsed.data.capacityRules !== undefined
            ? parsed.data.capacityRules
            : (baseSnapshot.capacityRules ?? null),
        policyOverrides:
          parsed.data.policyOverrides !== undefined
            ? parsed.data.policyOverrides
            : (baseSnapshot.policyOverrides ?? null),
        optionContent:
          parsed.data.optionContent !== undefined
            ? parsed.data.optionContent
            : ((baseSnapshot as Record<string, unknown>).optionContent ?? null),
      };

      const version = await createCatalogEntityVersion({
        tx,
        entityType: 'TourOption',
        entityId: optionId,
        parentEntityType: 'Tour',
        parentEntityId: tourId,
        snapshot: updated,
        before: latestDraftVersion?.snapshot ?? existing,
        status: updated.status === 'inactive' ? 'archived' : 'draft',
        createdById: admin.id,
        createdByEmail: admin.email,
      });

      return { option: updated, version };
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'UPDATE_TOUR_OPTION',
      targetType: 'TourOption',
      targetId: optionId,
      metadata: {
        tourId,
        before: existing,
        after: result.option,
        changes: parsed.data,
        version: result.version,
      },
      ip: getClientIp(req),
    });

    return successResponse(result.option);
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// DELETE /api/admin/tours/[id]/options/[optionId]
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('tours:write');
    const { id: tourId, optionId } = await params;

    const existing = await prisma.tourOption.findFirst({
      where: { id: optionId, tourId },
    });
    if (!existing) return errorResponse('Option not found', 404);

    const version = await prisma.$transaction(async (tx) => {
      const archivedSnapshot = {
        ...existing,
        status: 'inactive',
        isDefault: false,
      };

      return createCatalogEntityVersion({
        tx,
        entityType: 'TourOption',
        entityId: optionId,
        parentEntityType: 'Tour',
        parentEntityId: tourId,
        snapshot: archivedSnapshot,
        before: existing,
        status: 'archived',
        changeNote: 'Option archived in draft workspace. Publish to apply live removal.',
        createdById: admin.id,
        createdByEmail: admin.email,
      });
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'DELETE_TOUR_OPTION',
      targetType: 'TourOption',
      targetId: optionId,
      metadata: { tourId, title: existing.title, before: existing, version },
      ip: getClientIp(req),
    });

    return successResponse({ message: 'Option moved to archived draft state.' });
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
