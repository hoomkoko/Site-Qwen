export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, safeJsonParse, logAudit, getClientIp } from "@/lib/api-utils";
import { updateBookingSchema, validateBody } from "@/lib/validations";
import { sendBookingStatusEmail } from "@/lib/email";
import { log } from "@/lib/logger";

type Params = { params: Promise<{ id: string }> };

// GET /api/bookings/[id] — owner or admin
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const user = await requireAuth();
    const { id } = await params;

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        tour: true,
        user: { select: { id: true, name: true, email: true, phone: true } },
      },
    });

    if (!booking) return errorResponse("Booking not found", 404);
    if (booking.userId !== user.id && user.role !== "ADMIN") {
      return errorResponse("Access denied", 403);
    }

    return successResponse(booking);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}

// PUT /api/bookings/[id] — admin updates status
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const body = await safeJsonParse(req);
    if (!body) return errorResponse("Invalid JSON body", 400);

    const validation = validateBody(updateBookingSchema, body);
    if (!validation.success) return validation.response;

    const { status, paymentStatus, rescheduleDate, iyzicoToken, iyzicoPaymentId } = validation.data;

    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking) return errorResponse("Booking not found", 404);

    // User can only cancel or reschedule their own; admin can update any status
    if (user.role !== "ADMIN") {
      if (booking.userId !== user.id) return errorResponse("Access denied", 403);

      // Reschedule flow
      if (rescheduleDate) {
        if (booking.status !== "PENDING" && booking.status !== "PAID") {
          return errorResponse("Only pending or paid bookings can be rescheduled", 400);
        }
        const newDate = new Date(rescheduleDate);
        if (isNaN(newDate.getTime()) || newDate <= new Date()) {
          return errorResponse("Invalid reschedule date", 400);
        }
        const rescheduled = await prisma.booking.update({
          where: { id },
          data: { bookingDate: newDate },
          include: { tour: { select: { id: true, title: true, slug: true } } },
        });
        return successResponse(rescheduled);
      }

      if (status !== "CANCELLED") return errorResponse("You can only cancel your booking", 400);
      if (booking.status !== "PENDING" && booking.status !== "PAID") {
        return errorResponse("Only pending or paid bookings can be cancelled", 400);
      }

      // If cancelling a PAID booking, calculate refund based on cancellation policy
      if (status === "CANCELLED" && booking.status === "PAID") {
        const policy = await prisma.cancellationPolicy.findUnique({
          where: { tourId: booking.tourId },
        });

        let refundPercent = 0;
        if (policy && booking.bookingDate) {
          const hoursUntilTour = Math.floor(
            (booking.bookingDate.getTime() - Date.now()) / (1000 * 3600)
          );
          if (hoursUntilTour >= policy.freeCancelHours) {
            refundPercent = 100;
          } else if (hoursUntilTour >= policy.partialHours) {
            refundPercent = policy.partialRefund;
          }
        }

        const refundAmount = (booking.totalPrice * refundPercent) / 100;
        await prisma.booking.update({
          where: { id },
          data: { status: "CANCELLED", paymentStatus: "REFUNDED" },
        });

        const bookingUser = await prisma.user.findUnique({ where: { id: booking.userId }, select: { name: true, email: true } });
        const tourInfo = await prisma.tour.findUnique({ where: { id: booking.tourId }, select: { title: true } });
        if (bookingUser?.email) {
          sendBookingStatusEmail(
            { name: bookingUser.name, email: bookingUser.email },
            { title: tourInfo?.title ?? "Tour" },
            "CANCELLED",
            id
          );
        }

        return successResponse({
          booking: { id, status: "CANCELLED" },
          refund: {
            eligiblePercent: refundPercent,
            eligibleAmount: refundAmount,
            note: refundPercent === 100
              ? "Tam iade uygulanacak"
              : refundPercent > 0
              ? `%${refundPercent} iade uygulanacak (${refundAmount.toFixed(2)} TRY)`
              : "İptal koşulları nedeniyle iade yapılamaz",
          },
        });
      }
    }

    const updated = await prisma.booking.update({
      where: { id },
      data: {
        status: status ?? booking.status,
        paymentStatus: paymentStatus ?? booking.paymentStatus,
        iyzicoToken: iyzicoToken ?? booking.iyzicoToken,
        iyzicoPaymentId: iyzicoPaymentId ?? booking.iyzicoPaymentId,
      },
      include: { tour: { select: { id: true, title: true, slug: true } } },
    });

    if (user.role === "ADMIN") {
      await logAudit({
        userId: user.id,
        userEmail: user.email ?? "",
        action: "UPDATE_BOOKING",
        targetType: "Booking",
        targetId: id,
        metadata: { status, paymentStatus },
        ip: getClientIp(req),
      });
      log("info", "ADMIN_ACTION", { userId: user.id, ip: getClientIp(req), details: { action: "UPDATE_BOOKING", targetId: id } });
    }

    // Send status notification email for PAID or CANCELLED
    if (status && ["PAID", "CANCELLED"].includes(status)) {
      const bookingUser = await prisma.user.findUnique({ where: { id: booking.userId }, select: { name: true, email: true } });
      if (bookingUser?.email) {
        sendBookingStatusEmail(
          { name: bookingUser.name, email: bookingUser.email },
          { title: updated.tour?.title ?? "Tour" },
          status,
          id
        );
      }
    }

    // B17 — Award loyalty points when booking marked as PAID (10 pts per €1)
    if (status === "PAID" && booking.status !== "PAID") {
      try {
        const pointsEarned = Math.floor(booking.totalPrice * 10);
        if (pointsEarned > 0) {
          await prisma.user.update({
            where: { id: booking.userId },
            data: { loyaltyPoints: { increment: pointsEarned } },
          });
          log("info", "LOYALTY_POINTS_AWARDED", { userId: booking.userId, details: { pointsEarned, bookingId: id } });
        }
      } catch (loyaltyErr) {
        log("error", "LOYALTY_POINTS_ERROR", { details: { error: String(loyaltyErr) } });
      }
    }

    return successResponse(updated);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}

// DELETE /api/bookings/[id] — admin only
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;

    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking) return errorResponse("Booking not found", 404);

    await prisma.booking.delete({ where: { id } });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? "",
      action: "DELETE_BOOKING",
      targetType: "Booking",
      targetId: id,
      metadata: { tourId: booking.tourId, totalPrice: booking.totalPrice },
      ip: getClientIp(req),
    });
    log("info", "ADMIN_ACTION", { userId: admin.id, ip: getClientIp(req), details: { action: "DELETE_BOOKING", targetId: id } });

    return successResponse({ message: "Booking deleted" });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
