export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { Prisma } from '@/generated/prisma';
import { prisma } from '@/lib/prisma';
import {
  errorResponse,
  successResponse,
  safeJsonParse,
  getClientIp,
  sanitizeIpForIyzico,
  logApiTrace,
  startRequestTrace,
  withTraceHeaders,
} from '@/lib/api-utils';
import { validateBody } from '@/lib/validations';
import { initializeCheckoutPaymentSchema } from '@/lib/checkout-schemas';
import { getIyzipay } from '@/lib/iyzipay';
import { log } from '@/lib/logger';
import {
  allocateQuoteAcrossItems,
  calculateCheckoutItemSubtotal,
  calculateCheckoutQuote,
  PromoCalculationInput,
} from '@/lib/pricing';
import { signCallbackPayload } from '@/lib/security';
import { resolveCheckoutUser, validatePickupAnswersForCheckoutItems } from '@/lib/checkout-server';
import { AuthError } from '@/lib/auth';
import { analyzeFraudRisk } from '@/lib/fraud-detection';
import {
  extractOptionIdFromSelection,
  validateTourOptionSelectionAvailability,
} from '@/lib/option-availability';

export async function POST(req: NextRequest) {
  const trace = startRequestTrace(req, '/api/payments/initialize');
  try {
    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const validation = validateBody(initializeCheckoutPaymentSchema, body);
    if (!validation.success) return validation.response;

    const { cartItems, firstName, lastName, email, phone, promoCode } = validation.data;
    const user = await resolveCheckoutUser({ firstName, lastName, email });

    // Fraud risk & availability checks run after lineItems are built
    const clientIp = getClientIp(req);

    if (cartItems.length === 0) {
      logApiTrace(trace, {
        event: 'PAYMENT_INITIALIZE_API',
        statusCode: 400,
        level: 'warn',
        details: { reason: 'empty_cart' },
      });
      return errorResponse('Cart is empty', 400);
    }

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
      const subtotal = calculateCheckoutItemSubtotal(tour, {
        ...item,
        adultCount,
        childCount,
        infantCount,
      });

      return {
        tour,
        item,
        adultCount,
        childCount,
        infantCount,
        subtotal,
      };
    });

    const pickupValidation = await validatePickupAnswersForCheckoutItems(cartItems);
    if (!pickupValidation.ok) {
      return errorResponse(pickupValidation.message, 400);
    }

    // ──── AVAILABILITY RE-CHECK AT PAYMENT TIME ────
    for (const lineItem of lineItems) {
      if (!lineItem.item.date) continue;

      const slotsNeeded = lineItem.adultCount + lineItem.childCount + lineItem.infantCount;
      const availabilityCheck = await validateTourOptionSelectionAvailability(prisma, {
        tourId: lineItem.tour.id,
        date: lineItem.item.date,
        requestedSlots: slotsNeeded,
        optionId: extractOptionIdFromSelection(lineItem.item.option),
        excludeCartItemIds: lineItem.item.cartId ? [lineItem.item.cartId] : [],
      });

      if (!availabilityCheck.ok) {
        if (availabilityCheck.reason === 'OPTION_NOT_FOUND') {
          return errorResponse(`${lineItem.tour.title} — seçilen seçenek artık geçerli değil`, 409);
        }

        if (availabilityCheck.reason === 'OPTION_BLOCKED') {
          return errorResponse(
            `${lineItem.tour.title} — ${availabilityCheck.option?.title ?? 'seçilen seçenek'} bu tarih için müsait değil`,
            409
          );
        }

        const remaining =
          'option' in availabilityCheck
            ? (availabilityCheck.option?.availableSlots ?? 0)
            : (availabilityCheck.snapshot?.availableSlots ?? 0);
        return errorResponse(
          `${lineItem.tour.title} — yeterli slot kalmadı (Kalan: ${remaining}, Gerekli: ${slotsNeeded})`,
          409
        );
      }
    }
    // ──── AVAILABILITY RE-CHECK END ────

    // Fraud risk check — uses monetary subtotal
    const monetarySubtotal = lineItems.reduce((sum, item) => sum + item.subtotal, 0);
    const fraudResult = await analyzeFraudRisk({
      ip: clientIp,
      userId: user.id || undefined,
      amount: monetarySubtotal,
      promoCode: promoCode ?? undefined,
    });

    if (fraudResult.blocked) {
      logApiTrace(trace, {
        event: 'PAYMENT_INITIALIZE_API',
        statusCode: 403,
        level: 'warn',
        userId: user.id || undefined,
        details: {
          reason: 'fraud_blocked',
          riskScore: fraudResult.riskScore,
          reasons: fraudResult.reasons,
        },
      });
      return errorResponse('Payment request could not be processed', 403);
    }

    if (fraudResult.flagged && user.id) {
      prisma.notification
        .create({
          data: {
            userId: user.id,
            type: 'SYSTEM',
            title: 'Payment requires review',
            message:
              'Your payment is being reviewed for security purposes. If you have questions, please contact support.',
            icon: 'shield',
          },
        })
        .catch(() => {});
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
        logApiTrace(trace, {
          event: 'PAYMENT_INITIALIZE_API',
          statusCode: 400,
          level: 'warn',
          userId: user.id,
          details: { reason: 'promo_invalid', promoCode },
        });
        return errorResponse('Promo code is not valid or has expired', 400);
      } else {
        logApiTrace(trace, {
          event: 'PAYMENT_INITIALIZE_API',
          statusCode: 404,
          level: 'warn',
          userId: user.id,
          details: { reason: 'promo_missing', promoCode },
        });
        return errorResponse('Promo code not found', 404);
      }
    }

    const quote = calculateCheckoutQuote(subtotal, promo);
    if (quote.total <= 0) {
      logApiTrace(trace, {
        event: 'PAYMENT_INITIALIZE_API',
        statusCode: 400,
        level: 'warn',
        userId: user.id,
        details: { reason: 'invalid_total', subtotal },
      });
      return errorResponse('Invalid total price', 400);
    }

    const allocations = allocateQuoteAcrossItems(
      lineItems.map((item) => item.subtotal),
      quote
    );

    const bookingIds: string[] = [];
    const basketItems: Array<{
      id: string;
      name: string;
      category1: string;
      itemType: string;
      price: string;
    }> = [];

    try {
      const created = await prisma.$transaction(async (tx) => {
        const ids: string[] = [];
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
          });
          ids.push(booking.id);

          basketItems.push({
            id: current.tour.id,
            name: current.tour.title.substring(0, 50),
            category1: 'Tour',
            itemType: 'VIRTUAL',
            price: allocation.total.toFixed(2),
          });
        }
        return ids;
      });

      bookingIds.push(...created);
    } catch (txErr) {
      log('error', 'PAYMENT_BOOKING_CREATE_FAILED', { details: { error: String(txErr) } });
      logApiTrace(trace, {
        event: 'PAYMENT_INITIALIZE_API',
        statusCode: 500,
        level: 'error',
        userId: user.id,
        details: { error: String(txErr) },
      });
      return errorResponse('Failed to prepare booking records', 500);
    }

    const conversationId = `sealand_${Date.now()}`;
    const ip = sanitizeIpForIyzico(getClientIp(req));
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    const sig = signCallbackPayload(bookingIds);
    const iyzipay = getIyzipay();

    const request = {
      locale: 'tr' as const,
      conversationId,
      price: quote.total.toFixed(2),
      paidPrice: quote.total.toFixed(2),
      currency: 'TRY' as const,
      basketId: `basket_${Date.now()}`,
      paymentGroup: 'PRODUCT' as const,
      callbackUrl: `${baseUrl}/api/payments/callback?bookingIds=${bookingIds.join(',')}&sig=${sig}`,
      enabledInstallments: [1, 2, 3, 6, 9],
      buyer: {
        id: user.id,
        name: firstName,
        surname: lastName,
        gsmNumber: phone,
        email,
        identityNumber: '00000000000',
        registrationAddress: user.address || 'Sealand Trip',
        ip,
        city: 'Antalya',
        country: 'Turkey',
      },
      shippingAddress: {
        contactName: `${firstName} ${lastName}`.trim(),
        city: 'Antalya',
        country: 'Turkey',
        address: 'Sealand Trip',
      },
      billingAddress: {
        contactName: `${firstName} ${lastName}`.trim(),
        city: 'Antalya',
        country: 'Turkey',
        address: 'Sealand Trip',
      },
      basketItems,
    };

    return new Promise<Response>((resolve) => {
      iyzipay.checkoutFormInitialize.create(
        request,
        async (err: unknown, result: Record<string, unknown>) => {
          if (err) {
            await prisma.booking.deleteMany({
              where: { id: { in: bookingIds }, paymentStatus: 'PENDING' },
            });
            log('error', 'IYZICO_INIT_ERROR', { details: { error: String(err) } });
            const response = errorResponse('Payment initialization failed', 500);
            logApiTrace(trace, {
              event: 'PAYMENT_INITIALIZE_API',
              statusCode: 500,
              level: 'error',
              userId: user.id,
              details: { error: String(err), bookingCount: bookingIds.length },
            });
            resolve(withTraceHeaders(response, trace));
            return;
          }

          if (result.status !== 'success') {
            await prisma.booking.deleteMany({
              where: { id: { in: bookingIds }, paymentStatus: 'PENDING' },
            });
            log('error', 'IYZICO_INIT_FAILED', { details: { errorMessage: result.errorMessage } });
            const response = errorResponse(
              (result.errorMessage as string) || 'Payment initialization failed',
              400
            );
            logApiTrace(trace, {
              event: 'PAYMENT_INITIALIZE_API',
              statusCode: 400,
              level: 'warn',
              userId: user.id,
              details: { errorMessage: result.errorMessage, bookingCount: bookingIds.length },
            });
            resolve(withTraceHeaders(response, trace));
            return;
          }

          const response = successResponse({
            checkoutFormContent: result.checkoutFormContent,
            token: result.token,
            bookingIds,
            quote,
          });
          logApiTrace(trace, {
            event: 'PAYMENT_INITIALIZE_API',
            statusCode: 200,
            userId: user.id,
            details: {
              bookingCount: bookingIds.length,
              total: quote.total,
              promoCode: promoCode || null,
            },
          });
          resolve(withTraceHeaders(response, trace));
        }
      );
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    const message = err instanceof Error ? err.message : 'Internal server error';
    if (message.startsWith('Tour not found')) {
      logApiTrace(trace, {
        event: 'PAYMENT_INITIALIZE_API',
        statusCode: 404,
        level: 'warn',
        details: { error: message },
      });
      return errorResponse(message, 404);
    }
    if (message.startsWith('Tour not available')) {
      logApiTrace(trace, {
        event: 'PAYMENT_INITIALIZE_API',
        statusCode: 400,
        level: 'warn',
        details: { error: message },
      });
      return errorResponse(message, 400);
    }
    log('error', 'PAYMENT_INIT_ERROR', { details: { error: String(err) } });
    logApiTrace(trace, {
      event: 'PAYMENT_INITIALIZE_API',
      statusCode: 500,
      level: 'error',
      details: { error: String(err) },
    });
    return errorResponse('Internal server error', 500);
  }
}
