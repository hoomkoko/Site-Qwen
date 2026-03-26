export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, safeJsonParse, validateRequired, getClientIp } from "@/lib/api-utils";
import { getIyzipay } from "@/lib/iyzipay";
import { log } from "@/lib/logger";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await safeJsonParse(req);
    if (!body) return errorResponse("Invalid JSON body", 400);

    const missing = validateRequired(body, ["cartItems", "firstName", "lastName", "email", "phone"]);
    if (missing) return errorResponse(`Missing required field: ${missing}`, 400);

    const cartItems = body.cartItems as Array<{
      tourId: string;
      adultCount?: number;
      childCount?: number;
    }>;

    if (!Array.isArray(cartItems) || cartItems.length === 0) {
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

      let itemPrice = 0;
      if (tour.pricingType === "PER_PERSON") {
        const adultUnitPrice = tour.adultPrice ?? tour.price;
        const childUnitPrice = tour.childPrice ?? tour.price * 0.5;
        itemPrice = adultUnitPrice * adultCount + childUnitPrice * childCount;
      } else {
        itemPrice = tour.price;
      }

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

    // Create bookings with PENDING status
    const bookingIds: string[] = [];
    for (const data of bookingDataList) {
      const booking = await prisma.booking.create({
        data: {
          userId: user.id,
          tourId: data.tourId,
          adultCount: data.adultCount,
          childCount: data.childCount,
          totalPrice: data.totalPrice,
          status: "PENDING",
        },
      });
      bookingIds.push(booking.id);
    }

    const conversationId = `sealand_${Date.now()}`;
    const ip = getClientIp(req);
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

    const iyzipay = getIyzipay();

    const request = {
      locale: "tr" as const,
      conversationId,
      price: totalPrice.toFixed(2),
      paidPrice: totalPrice.toFixed(2),
      currency: "TRY" as const,
      basketId: `basket_${Date.now()}`,
      paymentGroup: "PRODUCT" as const,
      callbackUrl: `${baseUrl}/api/payments/callback?bookingIds=${bookingIds.join(",")}`,
      enabledInstallments: [1, 2, 3, 6, 9],
      buyer: {
        id: user.id,
        name: String(body.firstName),
        surname: String(body.lastName),
        gsmNumber: String(body.phone),
        email: String(body.email),
        identityNumber: "11111111111", // TC required by Iyzico, placeholder for non-TR citizens
        registrationAddress: user.address || "Sealand Trip",
        ip: ip === "unknown" ? "127.0.0.1" : ip,
        city: "Antalya",
        country: "Turkey",
      },
      shippingAddress: {
        contactName: `${body.firstName} ${body.lastName}`,
        city: "Antalya",
        country: "Turkey",
        address: "Sealand Trip",
      },
      billingAddress: {
        contactName: `${body.firstName} ${body.lastName}`,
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
