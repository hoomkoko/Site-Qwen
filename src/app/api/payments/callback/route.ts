export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getIyzipay } from "@/lib/iyzipay";
import { sendBookingStatusEmail, sendGuestBookingInvite } from "@/lib/email";
import { log } from "@/lib/logger";
import { verifyCallbackSignature } from "@/lib/security";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const token = formData.get("token") as string;
    const bookingIdsParam = req.nextUrl.searchParams.get("bookingIds") || "";
    const sig = req.nextUrl.searchParams.get("sig") || "";
    const bookingIds = bookingIdsParam.split(",").filter(Boolean);

    if (!token) {
      return NextResponse.redirect(new URL("/checkout/failure?reason=no_token", req.url));
    }

    // Verify HMAC signature to prevent callback URL tampering
    if (!verifyCallbackSignature(bookingIds, sig)) {
      log("warn", "CALLBACK_SIG_INVALID", { details: { bookingIds } });
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
      return NextResponse.redirect(new URL("/checkout/failure?reason=invalid_sig", baseUrl));
    }

    const iyzipay = getIyzipay();

    const result = await new Promise<Record<string, unknown>>((resolve) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      iyzipay.checkoutForm.retrieve(
        { locale: "tr" as const, token } as any,
        (_err: any, res: any) => resolve(res as Record<string, unknown>)
      );
    });

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

    // ⚡ Validate paidPrice matches expected total (prevent fraud)
    if (result.paymentStatus === "SUCCESS" || result.status === "success") {
      const returnedPrice = parseFloat((result.paidPrice ?? result.price ?? "0") as string);
      const expectedTotal =
        bookingIds.length > 0
          ? (
              await prisma.booking.aggregate({
                where: { id: { in: bookingIds } },
                _sum: { totalPrice: true },
              })
            )._sum.totalPrice ?? 0
          : 0;

      if (Math.abs(returnedPrice - expectedTotal) > 0.01) {
        log("error", "CALLBACK_PRICE_MISMATCH", {
          details: { returnedPrice, expectedTotal, bookingIds, token },
        });
        return NextResponse.redirect(new URL("/checkout/failure?reason=price_mismatch", baseUrl));
      }
    }

    if (result.paymentStatus === "SUCCESS" || result.status === "success") {
      // Update all related bookings to PAID
      for (const bookingId of bookingIds) {
        await prisma.booking.update({
          where: { id: bookingId },
          data: {
            status: "PAID",
            paymentStatus: "PAID",
            iyzicoPaymentId: (result.paymentId as string) || null,
            iyzicoToken: token,
          },
        });

        // Send payment confirmation emails + handle guest invite
        const booking = await prisma.booking.findUnique({
          where: { id: bookingId },
          include: {
            tour: { select: { title: true, capacity: true } },
            user: { select: { name: true, email: true, isGuest: true } },
          },
        });

        if (booking?.user?.email) {
          sendBookingStatusEmail(
            { name: booking.user.name, email: booking.user.email },
            { title: booking.tour.title },
            "PAID",
            bookingId
          );

          if (booking.user.isGuest) {
            sendGuestBookingInvite(
              { name: booking.user.name, email: booking.user.email },
              bookingId,
              booking.tour.title
            );
          }
        }

        // Upsert TourAvailability booked slots
        if (booking?.bookingDate) {
          try {
            await prisma.tourAvailability.upsert({
              where: { tourId_date: { tourId: booking.tourId, date: booking.bookingDate } },
              create: {
                tourId: booking.tourId,
                date: booking.bookingDate,
                totalSlots: booking.tour.capacity ?? 20,
                bookedSlots: booking.adultCount + booking.childCount,
              },
              update: {
                bookedSlots: { increment: booking.adultCount + booking.childCount },
              },
            });
          } catch (availErr) {
            log("error", "AVAILABILITY_UPDATE_ERROR", { details: { bookingId, error: String(availErr) } });
          }
        }
      }

      // Clean up CartReservations for these bookings' tours
      try {
        const paidBookingsData = await prisma.booking.findMany({
          where: { id: { in: bookingIds } },
          select: { userId: true, totalPrice: true, tourId: true },
        });
        const tourIds = [...new Set(paidBookingsData.map((b) => b.tourId))];
        await prisma.cartReservation.deleteMany({
          where: { tourId: { in: tourIds } },
        });

        // B17 — Award loyalty points (10 points per currency unit)
        const totalSpent = paidBookingsData.reduce((sum, b) => sum + b.totalPrice, 0);
        const pointsEarned = Math.floor(totalSpent * 10);
        const userId = paidBookingsData[0]?.userId;
        if (userId && pointsEarned > 0) {
          await prisma.user.update({
            where: { id: userId },
            data: { loyaltyPoints: { increment: pointsEarned } },
          });
          log("info", "LOYALTY_POINTS_AWARDED", { userId, details: { pointsEarned, totalSpent } });
        }
      } catch (postPaymentErr) {
        log("error", "POST_PAYMENT_CLEANUP_ERROR", { details: { error: String(postPaymentErr) } });
      }

      log("info", "PAYMENT_SUCCESS", {
        details: { bookingIds, paymentId: result.paymentId, token },
      });

      return NextResponse.redirect(
        new URL(`/checkout/success?bookingIds=${bookingIds.join(",")}`, baseUrl)
      );
    } else {
      // Payment failed — update bookings to FAILED
      for (const bookingId of bookingIds) {
        await prisma.booking.update({
          where: { id: bookingId },
          data: { status: "FAILED", paymentStatus: "FAILED" },
        });
      }

      const reason = (result.errorMessage as string) || "payment_failed";

      log("warn", "PAYMENT_FAILED", {
        details: { bookingIds, reason, token },
      });

      return NextResponse.redirect(
        new URL(`/checkout/failure?reason=${encodeURIComponent(reason)}`, baseUrl)
      );
    }
  } catch (err) {
    log("error", "PAYMENT_CALLBACK_ERROR", {
      details: { error: err instanceof Error ? err.message : "Unknown error" },
    });
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    return NextResponse.redirect(new URL("/checkout/failure?reason=server_error", baseUrl));
  }
}
