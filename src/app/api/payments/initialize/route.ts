export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, safeJsonParse, getClientIp, sanitizeIpForIyzico } from "@/lib/api-utils";
import { initializePaymentSchema, validateBody } from "@/lib/validations";
import { getIyzipay } from "@/lib/iyzipay";
import { log } from "@/lib/logger";
import { calculateBookingPrice } from "@/lib/pricing";
import { signCallbackPayload } from "@/lib/security";

export async function POST(req: NextRequest) {
  try {
    const body = await safeJsonParse(req);
    if (!body) return errorResponse("Invalid JSON body", 400);

    const validation = validateBody(initializePaymentSchema, body);
    if (!validation.success) return validation.response;

    const { cartItems, firstName, lastName, email, phone, promoCode } = validation.data;

    // ─── AUTH: Try session auth; fall back to guest user flow ──────────────
    let user: { id: string; address: string | null };
    try {
      user = await requireAuth();
    } catch (authErr) {
      if (!(authErr instanceof AuthError)) throw authErr;

      // Guest checkout: check for conflicting registered account
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing && !existing.isGuest) {
        return errorResponse("This email is registered. Please log in to continue.", 400);
      }

      if (existing?.isGuest) {
        user = existing;
      } else {
        // Create a transient guest user
        user = await prisma.user.create({
          data: {
            email,
            name: `${firstName} ${lastName}`.trim(),
            isGuest: true,
          },
          select: { id: true, address: true },
        });
        log("info", "GUEST_USER_CREATED", { userId: user.id, details: { email } });
      }
    }

    if (cartItems.length === 0) {
      return errorResponse("Cart is empty", 400);
    }

    // Validate tours and calculate prices
    const basketItems: Array<{
      id: string;
      name: string;
      category1: string;
      itemType: string;
      price: string;
    }> = [];

    let totalPrice = 0;
    const bookingDataList: Array<{
      tourId: string;
      adultCount: number;
      childCount: number;
      totalPrice: number;
    }> = [];

    for (const item of cartItems) {
      if (!item.tourId) continue;

      const tour = await prisma.tour.findUnique({ where: { id: item.tourId } });
      if (!tour) return errorResponse(`Tour not found: ${item.tourId}`, 404);
      if (tour.status !== "active") return errorResponse(`Tour not available: ${tour.title}`, 400);

      const adultCount = Math.max(1, parseInt(String(item.adultCount)) || 1);
      const childCount = Math.max(0, parseInt(String(item.childCount)) || 0);

      const itemPrice = calculateBookingPrice(tour, adultCount, childCount);

      totalPrice += itemPrice;

      basketItems.push({
        id: tour.id,
        name: tour.title.substring(0, 50),
        category1: "Tour",
        itemType: "VIRTUAL",
        price: itemPrice.toFixed(2),
      });

      bookingDataList.push({
        tourId: tour.id,
        adultCount,
        childCount,
        totalPrice: itemPrice,
      });
    }

    if (totalPrice <= 0) return errorResponse("Invalid total price", 400);

    // ─── PROMO CODE (server-side validation) ──────────────────────────────
    let discountAmount = 0;
    let appliedPromoId: string | undefined;

    if (promoCode) {
      const promo = await prisma.promoCode.findUnique({ where: { code: promoCode } });
      const now = new Date();

      if (
        promo &&
        promo.isActive &&
        (!promo.validFrom || promo.validFrom <= now) &&
        (!promo.validUntil || promo.validUntil >= now) &&
        (promo.maxUses === null || promo.usedCount < promo.maxUses)
      ) {
        if (promo.discountType === "PERCENT") {
          discountAmount = Math.min(totalPrice, (totalPrice * promo.discountValue) / 100);
        } else {
          discountAmount = Math.min(totalPrice, promo.discountValue);
        }
        appliedPromoId = promo.id;
      } else if (promo) {
        return errorResponse("Promo code is not valid or has expired", 400);
      } else {
        return errorResponse("Promo code not found", 404);
      }
    }

    const finalPrice = parseFloat((totalPrice - discountAmount).toFixed(2));
    if (finalPrice <= 0) return errorResponse("Discounted price cannot be zero", 400);

    // Create bookings with PENDING status
    const bookingIds: string[] = [];
    for (const data of bookingDataList) {
      // Prorate discount across items if promo applied
      const prorated = appliedPromoId
        ? parseFloat(((data.totalPrice / totalPrice) * finalPrice).toFixed(2))
        : data.totalPrice;
      const booking = await prisma.booking.create({
        data: {
          userId: user.id,
          tourId: data.tourId,
          adultCount: data.adultCount,
          childCount: data.childCount,
          totalPrice: prorated,
          status: "PENDING",
        },
      });
      bookingIds.push(booking.id);
    }

    // Increment promo code usedCount atomically
    if (appliedPromoId) {
      await prisma.promoCode.update({
        where: { id: appliedPromoId },
        data: { usedCount: { increment: 1 } },
      });
    }

    const conversationId = `sealand_${Date.now()}`;
    const ip = sanitizeIpForIyzico(getClientIp(req));
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

    // HMAC-sign the bookingIds to prevent tampering in callback
    const sig = signCallbackPayload(bookingIds);

    const iyzipay = getIyzipay();

    const request = {
      locale: "tr" as const,
      conversationId,
      price: finalPrice.toFixed(2),
      paidPrice: finalPrice.toFixed(2),
      currency: "TRY" as const,
      basketId: `basket_${Date.now()}`,
      paymentGroup: "PRODUCT" as const,
      callbackUrl: `${baseUrl}/api/payments/callback?bookingIds=${bookingIds.join(",")}&sig=${sig}`,
      enabledInstallments: [1, 2, 3, 6, 9],
      buyer: {
        id: user.id,
        name: firstName,
        surname: lastName,
        gsmNumber: phone,
        email: email,
        identityNumber: "11111111111", // TC required by Iyzico, placeholder for non-TR citizens
        registrationAddress: user.address || "Sealand Trip",
        ip,
        city: "Antalya",
        country: "Turkey",
      },
      shippingAddress: {
        contactName: `${firstName} ${lastName}`,
        city: "Antalya",
        country: "Turkey",
        address: "Sealand Trip",
      },
      billingAddress: {
        contactName: `${firstName} ${lastName}`,
        city: "Antalya",
        country: "Turkey",
        address: "Sealand Trip",
      },
      basketItems,
    };

    return new Promise<Response>((resolve) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      iyzipay.checkoutFormInitialize.create(request as any, ((err: any, result: any) => {
        if (err) {
          log("error", "IYZICO_INIT_ERROR", { details: { error: String(err) } });
          resolve(errorResponse("Payment initialization failed", 500));
          return;
        }

        if (result.status !== "success") {
          log("error", "IYZICO_INIT_FAILED", { details: { errorMessage: result.errorMessage } });
          resolve(errorResponse(
            (result.errorMessage as string) || "Payment initialization failed",
            400
          ));
          return;
        }

        resolve(successResponse({
          checkoutFormContent: result.checkoutFormContent,
          token: result.token,
          bookingIds,
        }));
      }) as any);
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log("error", "PAYMENT_INIT_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}
