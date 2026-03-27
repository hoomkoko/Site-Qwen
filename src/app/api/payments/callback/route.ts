export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getIyzipay } from "@/lib/iyzipay";
import { sendBookingStatusEmail } from "@/lib/email";
import { log } from "@/lib/logger";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const token = formData.get("token") as string;
    const bookingIdsParam = req.nextUrl.searchParams.get("bookingIds") || "";
    const bookingIds = bookingIdsParam.split(",").filter(Boolean);

    if (!token) {
      return NextResponse.redirect(new URL("/checkout/failure?reason=no_token", req.url));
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

        // Send payment confirmation emails
        const booking = await prisma.booking.findUnique({
          where: { id: bookingId },
          include: {
            tour: { select: { title: true } },
            user: { select: { name: true, email: true } },
          },
        });

        if (booking?.user?.email) {
          sendBookingStatusEmail(
            { name: booking.user.name, email: booking.user.email },
            { title: booking.tour.title },
            "PAID",
            bookingId
          );
        }
      }

      // B17 — Award loyalty points (10 points per €1)
      try {
        const paidBookings = await prisma.booking.findMany({
          where: { id: { in: bookingIds } },
          select: { userId: true, totalPrice: true },
        });
        const totalSpent = paidBookings.reduce((sum, b) => sum + b.totalPrice, 0);
        const pointsEarned = Math.floor(totalSpent * 10);
        const userId = paidBookings[0]?.userId;
        if (userId && pointsEarned > 0) {
          await prisma.user.update({
            where: { id: userId },
            data: { loyaltyPoints: { increment: pointsEarned } },
          });
          log("info", "LOYALTY_POINTS_AWARDED", { userId, details: { pointsEarned, totalSpent } });
        }
      } catch (loyaltyErr) {
        log("error", "LOYALTY_POINTS_ERROR", { details: { error: String(loyaltyErr) } });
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
