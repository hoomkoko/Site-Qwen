export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@/generated/prisma';
import { prisma } from '@/lib/prisma';
import { requireAuth, AuthError } from '@/lib/auth';
import { updateCartSchema, validateBody } from '@/lib/validations';
import { addToCartCheckoutSchema } from '@/lib/checkout-schemas';
import {
  extractOptionIdFromSelection,
  validateTourOptionSelectionAvailability,
} from '@/lib/option-availability';

function availabilityErrorResponse(
  reason:
    | 'TOUR_NOT_FOUND'
    | 'OPTION_NOT_FOUND'
    | 'OPTION_BLOCKED'
    | 'OPTION_INSUFFICIENT'
    | 'TOUR_BLOCKED'
    | 'TOUR_INSUFFICIENT',
  detail?: { availableSlots?: number; title?: string }
) {
  switch (reason) {
    case 'OPTION_NOT_FOUND':
      return NextResponse.json({ error: 'Seçilen seçenek artık geçerli değil' }, { status: 409 });
    case 'OPTION_BLOCKED':
      return NextResponse.json(
        {
          error: detail?.title
            ? `${detail.title} bu tarih için müsait değil`
            : 'Bu seçenek bu tarih için müsait değil',
        },
        { status: 409 }
      );
    case 'OPTION_INSUFFICIENT':
      return NextResponse.json(
        {
          error: detail?.title
            ? `${detail.title} için yeterli slot kalmadı. Kalan: ${detail.availableSlots ?? 0}`
            : `Seçilen seçenek için yeterli slot kalmadı. Kalan: ${detail?.availableSlots ?? 0}`,
        },
        { status: 409 }
      );
    case 'TOUR_BLOCKED':
      return NextResponse.json({ error: 'Bu tarih müsait değil' }, { status: 409 });
    case 'TOUR_INSUFFICIENT':
      return NextResponse.json(
        { error: `Müsait slot yetersiz. Kalan: ${detail?.availableSlots ?? 0}` },
        { status: 409 }
      );
    default:
      return NextResponse.json({ error: 'Tour not found' }, { status: 404 });
  }
}

export async function GET() {
  try {
    const user = await requireAuth();
    const items = await prisma.cartItem.findMany({
      where: { userId: user.id },
      include: {
        tour: {
          select: {
            id: true,
            title: true,
            slug: true,
            price: true,
            mainImage: true,
            adultPrice: true,
            adultDiscount: true,
            childPrice: true,
            childDiscount: true,
            infantPrice: true,
            infantDiscount: true,
            basePriceDiscount: true,
            pricingType: true,
            durationText: true,
            currency: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ items });
  } catch (err) {
    if (err instanceof AuthError)
      return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();

    const validation = validateBody(addToCartCheckoutSchema, body);
    if (!validation.success) return validation.response;
    const {
      tourId,
      adultCount,
      childCount,
      infantCount,
      hours,
      pricingType,
      date,
      time,
      language,
      option,
      addons,
      bookingAnswers,
    } = validation.data;
    const selectedOptionId = extractOptionIdFromSelection(option);

    // Encode PER_HOUR metadata into bookingAnswers so it survives cart persistence
    const enrichedAnswers: Record<string, string> = { ...(bookingAnswers ?? {}) };
    if (pricingType) enrichedAnswers['__pricingType__'] = pricingType;
    if (hours && hours > 0) enrichedAnswers['__hours__'] = String(hours);

    const tour = await prisma.tour.findUnique({
      where: { id: tourId },
      select: { id: true, capacity: true },
    });
    if (!tour) return NextResponse.json({ error: 'Tour not found' }, { status: 404 });

    // If a date is provided, use Serializable transaction for slot safety
    if (date) {
      const tourDate = new Date(date);

      const item = await prisma.$transaction(
        async (tx) => {
          // Uniqueness: tourId + date combination
          const duplicate = await tx.cartItem.findFirst({
            where: { userId: user.id, tourId, date },
          });
          if (duplicate) {
            throw new Error('ALREADY_IN_CART');
          }

          const held = await tx.cartReservation.aggregate({
            where: { tourId, date: tourDate, expiresAt: { gt: new Date() } },
            _sum: { slots: true },
          });
          const requestedSlots = (adultCount ?? 1) + (childCount ?? 0) + (infantCount ?? 0);
          const availabilityCheck = await validateTourOptionSelectionAvailability(tx, {
            tourId,
            date,
            requestedSlots,
            optionId: selectedOptionId,
          });

          if (!availabilityCheck.ok) {
            const detail =
              'option' in availabilityCheck
                ? {
                    availableSlots: availabilityCheck.option?.availableSlots,
                    title: availabilityCheck.option?.title,
                  }
                : {
                    availableSlots: availabilityCheck.snapshot?.availableSlots,
                  };
            throw new Error(
              `OPTION_AVAILABILITY:${availabilityCheck.reason}:${detail.availableSlots ?? ''}:${detail.title ?? ''}`
            );
          }

          const created = await tx.cartItem.create({
            data: {
              userId: user.id,
              tourId,
              adultCount: Math.max(0, adultCount),
              childCount: Math.max(0, childCount),
              infantCount: Math.max(0, infantCount ?? 0),
              date: date || null,
              time: time || null,
              language: language || null,
              option: option == null ? Prisma.JsonNull : (option as Prisma.InputJsonValue),
              addons: addons ?? [],
              bookingAnswers: enrichedAnswers,
            },
            include: {
              tour: {
                select: {
                  id: true,
                  title: true,
                  slug: true,
                  price: true,
                  mainImage: true,
                  adultPrice: true,
                  adultDiscount: true,
                  childPrice: true,
                  childDiscount: true,
                  infantPrice: true,
                  infantDiscount: true,
                  basePriceDiscount: true,
                  pricingType: true,
                  durationText: true,
                  currency: true,
                },
              },
            },
          });

          await tx.cartReservation.upsert({
            where: { cartItemId: created.id },
            create: {
              cartItemId: created.id,
              tourId,
              optionId: selectedOptionId ?? null,
              date: tourDate,
              slots: requestedSlots,
              expiresAt: new Date(Date.now() + 30 * 60 * 1000),
            },
            update: {
              optionId: selectedOptionId ?? null,
              slots: requestedSlots,
              expiresAt: new Date(Date.now() + 30 * 60 * 1000),
            },
          });

          return created;
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        }
      );

      return NextResponse.json({ item }, { status: 201 });
    }

    // No date — uniqueness: tourId + no date
    const duplicate = await prisma.cartItem.findFirst({
      where: { userId: user.id, tourId, date: null },
    });
    if (duplicate) {
      return NextResponse.json({ error: 'Zaten sepette' }, { status: 409 });
    }

    // No date — just create CartItem without slot check
    const item = await prisma.cartItem.create({
      data: {
        userId: user.id,
        tourId,
        adultCount: Math.max(0, adultCount),
        childCount: Math.max(0, childCount),
        infantCount: Math.max(0, infantCount ?? 0),
        date: date || null,
        time: time || null,
        language: language || null,
        option: option == null ? Prisma.JsonNull : (option as Prisma.InputJsonValue),
        addons: addons ?? [],
        bookingAnswers: enrichedAnswers,
      },
      include: {
        tour: {
          select: {
            id: true,
            title: true,
            slug: true,
            price: true,
            mainImage: true,
            adultPrice: true,
            adultDiscount: true,
            childPrice: true,
            childDiscount: true,
            infantPrice: true,
            infantDiscount: true,
            basePriceDiscount: true,
            pricingType: true,
            durationText: true,
            currency: true,
          },
        },
      },
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError)
      return NextResponse.json({ error: err.message }, { status: err.status });
    if (err instanceof Error) {
      if (err.message === 'ALREADY_IN_CART') {
        return NextResponse.json({ error: 'Zaten sepette' }, { status: 409 });
      }
      if (err.message === 'SLOT_BLOCKED') {
        return NextResponse.json({ error: 'Bu tarih müsait değil' }, { status: 409 });
      }
      if (err.message.startsWith('SLOT_INSUFFICIENT:')) {
        const remaining = err.message.split(':')[1];
        return NextResponse.json(
          { error: `Müsait slot yetersiz. Kalan: ${remaining}` },
          { status: 409 }
        );
      }
      if (err.message.startsWith('OPTION_AVAILABILITY:')) {
        const [, , reason, availableSlotsRaw, title] = err.message.split(':');
        return availabilityErrorResponse(
          reason as
            | 'TOUR_NOT_FOUND'
            | 'OPTION_NOT_FOUND'
            | 'OPTION_BLOCKED'
            | 'OPTION_INSUFFICIENT'
            | 'TOUR_BLOCKED'
            | 'TOUR_INSUFFICIENT',
          {
            availableSlots: availableSlotsRaw ? Number(availableSlotsRaw) : undefined,
            title: title || undefined,
          }
        );
      }
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      console.error('[CART_POST_ERROR] Prisma error', err.code, err.message);
      // P2034 = transaction conflict (Serializable) — client should retry
      if (err.code === 'P2034') {
        return NextResponse.json({ error: 'Slot meşgul, lütfen tekrar deneyin.' }, { status: 409 });
      }
      return NextResponse.json({ error: `Database error (${err.code})` }, { status: 500 });
    }
    console.error('[CART_POST_ERROR]', err);
    // Surface the actual error in development; generic in production
    const isDev = process.env.NODE_ENV !== 'production';
    const message = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ error: isDev ? message : 'Server error' }, { status: 500 });
  }
}

// PUT /api/cart — update cart item quantity
export async function PUT(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();

    const validation = validateBody(updateCartSchema, body);
    if (!validation.success) return validation.response;
    const { id, adultCount, childCount } = validation.data;

    const item = await prisma.cartItem.findUnique({ where: { id } });
    if (!item || item.userId !== user.id) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const data: Record<string, number> = {};
    if (adultCount !== undefined) data.adultCount = Math.max(0, adultCount);
    if (childCount !== undefined) data.childCount = Math.max(0, childCount);

    // Re-validate slot availability if date exists
    if (item.date) {
      const newAdult = data.adultCount ?? item.adultCount;
      const newChild = data.childCount ?? item.childCount;
      const newInfant = item.infantCount ?? 0;
      const newTotal = newAdult + newChild + newInfant;
      const availabilityCheck = await validateTourOptionSelectionAvailability(prisma, {
        tourId: item.tourId,
        date: item.date,
        requestedSlots: newTotal,
        optionId: extractOptionIdFromSelection(item.option),
        excludeCartItemIds: [item.id],
      });

      if (!availabilityCheck.ok) {
        const detail =
          'option' in availabilityCheck
            ? {
                availableSlots: availabilityCheck.option?.availableSlots,
                title: availabilityCheck.option?.title,
              }
            : {
                availableSlots: availabilityCheck.snapshot?.availableSlots,
              };
        return availabilityErrorResponse(
          availabilityCheck.reason as
            | 'TOUR_NOT_FOUND'
            | 'OPTION_NOT_FOUND'
            | 'OPTION_BLOCKED'
            | 'OPTION_INSUFFICIENT'
            | 'TOUR_BLOCKED'
            | 'TOUR_INSUFFICIENT',
          detail
        );
      }
    }

    const updated = await prisma.cartItem.update({
      where: { id },
      data,
      include: {
        tour: {
          select: {
            id: true,
            title: true,
            slug: true,
            price: true,
            mainImage: true,
            adultPrice: true,
            adultDiscount: true,
            childPrice: true,
            childDiscount: true,
            infantPrice: true,
            infantDiscount: true,
            basePriceDiscount: true,
            pricingType: true,
            durationText: true,
            currency: true,
          },
        },
      },
    });

    if (updated.date) {
      const slots =
        (updated.adultCount ?? 0) + (updated.childCount ?? 0) + (updated.infantCount ?? 0);
      await prisma.cartReservation.updateMany({
        where: { cartItemId: updated.id },
        data: {
          slots,
          expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        },
      });
    }

    return NextResponse.json({ item: updated });
  } catch (err) {
    if (err instanceof AuthError)
      return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(req.url);
    const itemId = searchParams.get('id');
    const clearAll = searchParams.get('all');

    if (clearAll === 'true') {
      // Get all cart item IDs before deleting (to clean up reservations)
      const userItems = await prisma.cartItem.findMany({
        where: { userId: user.id },
        select: { id: true },
      });
      const cartItemIds = userItems.map((i) => i.id);
      await prisma.cartReservation.deleteMany({ where: { cartItemId: { in: cartItemIds } } });
      await prisma.cartItem.deleteMany({ where: { userId: user.id } });
      return NextResponse.json({ message: 'Cart cleared' });
    }

    if (!itemId) return NextResponse.json({ error: 'Item id required' }, { status: 400 });

    const item = await prisma.cartItem.findUnique({ where: { id: itemId } });
    if (!item || item.userId !== user.id)
      return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // Delete reservation before cart item (FK cascade would handle it, but be explicit)
    await prisma.cartReservation.deleteMany({ where: { cartItemId: itemId } });
    await prisma.cartItem.delete({ where: { id: itemId } });
    return NextResponse.json({ message: 'Removed' });
  } catch (err) {
    if (err instanceof AuthError)
      return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
