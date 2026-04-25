export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { Prisma } from '@/generated/prisma';
import { prisma } from '@/lib/prisma';
import { requireAuth, AuthError } from '@/lib/auth';
import {
  errorResponse,
  successResponse,
  parsePagination,
  safeJsonParse,
  getClientIp,
  logApiTrace,
  startRequestTrace,
  withTraceHeaders,
} from '@/lib/api-utils';
import { validateBody } from '@/lib/validations';
import { createCheckoutOrderSchema } from '@/lib/checkout-schemas';
import { sendBookingConfirmation } from '@/lib/email';
import { log } from '@/lib/logger';
import { resolveCheckoutUser, validatePickupAnswersForCheckoutItems } from '@/lib/checkout-server';
import {
  allocateQuoteAcrossItems,
  calculateCheckoutItemSubtotal,
  calculateCheckoutQuote,
  PromoCalculationInput,
} from '@/lib/pricing';
import { hasAdminCapability } from '@sealand/auth';

// GET /api/bookings - user gets own bookings, admin gets all
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
    const canReadAllBookings = hasAdminCapability(user.role, 'bookings:read');

    const where = canReadAllBookings ? {} : { userId: user.id };

    const statusFilter = req.nextUrl.searchParams.get('status');
    if (statusFilter) {
      Object.assign(where, { status: statusFilter.toUpperCase() });
    }

    const cursor = req.nextUrl.searchParams.get('cursor');
    let paginationArgs: Record<string, unknown>;
    if (cursor) {
      paginationArgs = { take: limit, skip: 1, cursor: { id: cursor } };
    } else {
      paginationArgs = { take: limit, skip };
    }

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        include: {
          tour: { select: { id: true, title: true, slug: true, mainImage: true, price: true } },
          user: canReadAllBookings ? { select: { id: true, name: true, email: true } } : false,
        },
        orderBy: { createdAt: 'desc' },
        ...paginationArgs,
      }),
      prisma.booking.count({ where }),
    ]);

    const hasMore = bookings.length === limit;
    const nextCursor = hasMore && bookings.length > 0 ? bookings[bookings.length - 1].id : null;

    return successResponse({
      bookings,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit), nextCursor, hasMore },
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// POST /api/bookings - checkout creates one or more bookings
export async function POST(req: NextRequest) {
  const trace = startRequestTrace(req, '/api/bookings');
  try {
    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const validation = validateBody(createCheckoutOrderSchema, body);
    if (!validation.success) return validation.response;

    const { cartItems, firstName, lastName, email, promoCode } = validation.data;
    const user = await resolveCheckoutUser({ firstName, lastName, email });

    const tours = await prisma.tour.findMany({
      where: { id: { in: cartItems.map((item) => item.tourId) } },
    });
    const toursById = new Map(tours.map((tour) => [tour.id, tour]));

    const lineItems = cartItems.map((item) => {
      const tour = toursById.get(item.tourId);
      if (!tour) {
        throw new Error(`Tour not found: ${item.tourId}`);
      }
      if (tour.status !== 'active') {
        throw new Error(`Tour not available: ${tour.title}`);
      }

      const adultCount = Math.max(1, item.adultCount ?? 1);
      const childCount = Math.max(0, item.childCount ?? 0);
      const infantCount = Math.max(0, item.infantCount ?? 0);
      const totalGuests = adultCount + childCount + infantCount;
      if (totalGuests > tour.capacity) {
        throw new Error(`Booking exceeds tour capacity for ${tour.title}`);
      }

      return {
        tour,
        item,
        adultCount,
        childCount,
        infantCount,
        subtotal: calculateCheckoutItemSubtotal(tour, {
          ...item,
          adultCount,
          childCount,
          infantCount,
        }),
      };
    });

    const pickupValidation = await validatePickupAnswersForCheckoutItems(cartItems);
    if (!pickupValidation.ok) {
      return errorResponse(pickupValidation.message, 400);
    }

    const subtotal = lineItems.reduce((sum, item) => sum + item.subtotal, 0);
    let promo: PromoCalculationInput | null = null;

    if (promoCode) {
      const promoRecord = await prisma.promoCode.findUnique({ where: { code: promoCode } });
      const now = new Date();
      if (
        promoRecord &&
        promoRecord.isActive &&
        (!promoRecord.validFrom || promoRecord.validFrom <= now) &&
        (!promoRecord.validUntil || promoRecord.validUntil >= now) &&
        (promoRecord.maxUses === null || promoRecord.usedCount < promoRecord.maxUses)
      ) {
        promo = {
          discountType: promoRecord.discountType,
          discountValue: promoRecord.discountValue,
        };
      } else if (promoRecord) {
        return errorResponse('Promo code is not valid or has expired', 400);
      } else {
        return errorResponse('Promo code not found', 404);
      }
    }

    const quote = calculateCheckoutQuote(subtotal, promo);
    const allocations = allocateQuoteAcrossItems(
      lineItems.map((item) => item.subtotal),
      quote
    );

    const bookings = await prisma.$transaction(async (tx) => {
      const created = [];
      for (let index = 0; index < lineItems.length; index += 1) {
        const current = lineItems[index];
        const allocation = allocations[index];
        const booking = await tx.booking.create({
          data: {
            userId: user.id,
            tourId: current.tour.id,
            adultCount: current.adultCount,
            childCount: current.childCount,
            infantCount: current.infantCount,
            subtotalPrice: allocation.subtotal,
            promoCode: promoCode || null,
            promoDiscount: allocation.promoDiscount,
            taxAmount: allocation.tax,
            totalPrice: allocation.total,
            bookingDate: current.item.date ? new Date(current.item.date) : null,
            bookingTime: current.item.time || null,
            bookingLanguage: current.item.language || null,
            bookingOption:
              current.item.option == null
                ? Prisma.JsonNull
                : (current.item.option as Prisma.InputJsonValue),
            bookingAddons: current.item.addons ?? [],
            bookingAnswers: current.item.bookingAnswers ?? {},
            sourceCartItemId: current.item.cartId || null,
            status: 'PENDING',
            paymentStatus: 'PENDING',
          },
          include: {
            tour: { select: { id: true, title: true, slug: true, mainImage: true } },
          },
        });
        created.push(booking);
      }
      return created;
    });

    log('info', 'BOOKING_CREATED', {
      userId: user.id,
      ip: getClientIp(req),
      details: {
        bookingIds: bookings.map((booking) => booking.id),
        totalPrice: quote.total,
        itemCount: bookings.length,
      },
    });

    if (user.email && bookings.length > 0) {
      const primary = bookings[0];
      const primaryWithTour = primary as typeof primary & {
        tour: { title: string; slug: string | null };
      };
      sendBookingConfirmation(
        {
          id: primary.id,
          adultCount: primary.adultCount,
          childCount: primary.childCount,
          totalPrice: primary.totalPrice,
          createdAt: primary.createdAt,
        },
        { title: primaryWithTour.tour.title, slug: primaryWithTour.tour.slug ?? '' },
        { name: user.name ?? '', email: user.email }
      );
    }

    const response = successResponse(
      {
        bookings,
        quote,
      },
      201
    );
    logApiTrace(trace, {
      event: 'BOOKING_CREATE_API',
      statusCode: 201,
      userId: user.id,
      details: { bookingCount: bookings.length, total: quote.total, promoCode: promoCode || null },
    });
    return withTraceHeaders(response, trace);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    const message = err instanceof Error ? err.message : 'Internal server error';
    if (message.startsWith('Tour not found')) {
      logApiTrace(trace, {
        event: 'BOOKING_CREATE_API',
        statusCode: 404,
        level: 'warn',
        details: { error: message },
      });
      return errorResponse(message, 404);
    }
    if (message.startsWith('Tour not available') || message.startsWith('Booking exceeds')) {
      logApiTrace(trace, {
        event: 'BOOKING_CREATE_API',
        statusCode: 400,
        level: 'warn',
        details: { error: message },
      });
      return errorResponse(message, 400);
    }
    logApiTrace(trace, {
      event: 'BOOKING_CREATE_API',
      statusCode: 500,
      level: 'error',
      details: { error: String(err) },
    });
    return errorResponse('Internal server error', 500);
  }
}
