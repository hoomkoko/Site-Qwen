import type { Prisma } from '@/generated/prisma';
import { AuthError, requireAuth } from '@/lib/auth';
import { getPickupCoordinateAnswers, hasRequiredPickupBookingAnswers } from '@/lib/checkout';
import {
  getPickupGeofenceFromOptionContent,
  isPointInsidePickupGeofence,
  type PickupGeofence,
} from '@/lib/geofence';
import { extractOptionIdFromSelection } from '@/lib/option-availability';
import { prisma } from '@/lib/prisma';
import { log } from '@/lib/logger';

interface CheckoutUserContact {
  firstName: string;
  lastName?: string;
  email: string;
}

export async function resolveCheckoutUser(contact: CheckoutUserContact) {
  try {
    return await requireAuth();
  } catch (err) {
    if (!(err instanceof AuthError)) throw err;

    const email = contact.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing && !existing.isGuest) {
      throw new AuthError('This email is registered. Please log in to continue.', 400);
    }

    if (existing?.isGuest) {
      return existing;
    }

    const created = await prisma.user.create({
      data: {
        email,
        name: `${contact.firstName} ${contact.lastName ?? ''}`.trim(),
        isGuest: true,
      },
    });

    log('info', 'GUEST_USER_CREATED', {
      userId: created.id,
      details: { email },
    });

    return created;
  }
}

type CheckoutPickupValidationItem = {
  tourId: string;
  option?: unknown;
  bookingAnswers?: Record<string, string>;
};

function asRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function isPickupEnabledOption(option: {
  meetingOverride: Prisma.JsonValue | null;
  optionContent: Prisma.JsonValue | null;
}) {
  const meetingOverride = asRecord(option.meetingOverride);
  if (meetingOverride?.pickupOverrideEnabled === true) {
    return true;
  }

  const optionContent = asRecord(option.optionContent);
  const operations = asRecord(optionContent?.operations);
  const logistics = asRecord(operations?.logistics);

  return (
    operations?.logisticsMode === 'pickup' ||
    Array.isArray(logistics?.pickupAreas) ||
    Boolean(getPickupGeofenceFromOptionContent(option.optionContent))
  );
}

function isClientMarkedPickup(option: unknown) {
  return asRecord(option)?.pickupEnabled === true;
}

export async function validatePickupAnswersForCheckoutItems(items: CheckoutPickupValidationItem[]) {
  const optionIds = [
    ...new Set(
      items
        .map((item) => extractOptionIdFromSelection(item.option))
        .filter((optionId): optionId is string => Boolean(optionId))
    ),
  ];

  const optionRows =
    optionIds.length > 0
      ? await prisma.tourOption.findMany({
          where: { id: { in: optionIds } },
          select: {
            id: true,
            meetingOverride: true,
            optionContent: true,
          },
        })
      : [];
  const pickupOptionIds = new Set(
    optionRows.filter((option) => isPickupEnabledOption(option)).map((option) => option.id)
  );
  const pickupGeofenceByOptionId = new Map<string, PickupGeofence>(
    optionRows
      .map(
        (option) => [option.id, getPickupGeofenceFromOptionContent(option.optionContent)] as const
      )
      .filter((entry): entry is readonly [string, PickupGeofence] => Boolean(entry[1]))
  );

  for (const item of items) {
    const optionId = extractOptionIdFromSelection(item.option);
    const requiresPickup =
      (optionId ? pickupOptionIds.has(optionId) : false) || isClientMarkedPickup(item.option);

    if (requiresPickup && !hasRequiredPickupBookingAnswers(item.bookingAnswers)) {
      return {
        ok: false as const,
        tourId: item.tourId,
        message: 'Hotel Name and Hotel Address are required for pickup bookings.',
      };
    }

    const pickupGeofence = optionId ? pickupGeofenceByOptionId.get(optionId) : null;
    if (requiresPickup && pickupGeofence) {
      const pickupCoordinate = getPickupCoordinateAnswers(item.bookingAnswers);
      if (!pickupCoordinate) {
        return {
          ok: false as const,
          tourId: item.tourId,
          message: 'Please select your hotel location on the pickup map.',
        };
      }

      if (!isPointInsidePickupGeofence(pickupCoordinate, pickupGeofence)) {
        return {
          ok: false as const,
          tourId: item.tourId,
          message: 'Selected pickup location is outside the configured pickup zone.',
        };
      }
    }
  }

  return { ok: true as const };
}
