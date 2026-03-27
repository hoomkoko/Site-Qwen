export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, safeJsonParse, isValidStatus, logAudit, getClientIp } from "@/lib/api-utils";
import { sendBookingStatusEmail } from "@/lib/email";
import { BookingStatus } from "@/generated/prisma";
import { log } from "@/lib/logger";

const BOOKING_STATUSES = ["PENDING", "PAID", "FAILED", "CANCELLED"];
const PAYMENT_STATUSES = ["PENDING", "PAID", "REFUNDED", "FAILED"];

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

    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking) return errorResponse("Booking not found", 404);

    // User can only cancel or reschedule their own; admin can update any status
    if (user.role !== "ADMIN") {
      if (booking.userId !== user.id) return errorResponse("Access denied", 403);

      // Reschedule flow
      if (body.rescheduleDate) {
        if (booking.status !== "PENDING" && booking.status !== "PAID") {
          return errorResponse("Only pending or paid bookings can be rescheduled", 400);
        }
        const newDate = new Date(body.rescheduleDate as string);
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

      if (body.status !== "CANCELLED") return errorResponse("You can only cancel your booking", 400);
      if (booking.status !== "PENDING") return errorResponse("Only pending bookings can be cancelled", 400);
    }

    if (body.status && !isValidStatus(body.status, BOOKING_STATUSES)) {
      return errorResponse("Invalid booking status", 400);
    }
    if (body.paymentStatus && !isValidStatus(body.paymentStatus, PAYMENT_STATUSES)) {
      return errorResponse("Invalid payment status", 400);
    }

    const updated = await prisma.booking.update({
      where: { id },
      data: {
        status: (body.status as BookingStatus) ?? booking.status,
        paymentStatus: (body.paymentStatus as string) ?? booking.paymentStatus,
        iyzicoToken: (body.iyzicoToken as string) ?? booking.iyzicoToken,
        iyzicoPaymentId: (body.iyzicoPaymentId as string) ?? booking.iyzicoPaymentId,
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
        metadata: { status: body.status, paymentStatus: body.paymentStatus },
        ip: getClientIp(req),
      });
      log("info", "ADMIN_ACTION", { userId: user.id, ip: getClientIp(req), details: { action: "UPDATE_BOOKING", targetId: id } });
    }

    // Send status notification email for PAID or CANCELLED
    if (body.status && ["PAID", "CANCELLED"].includes(body.status as string)) {
      const bookingUser = await prisma.user.findUnique({ where: { id: booking.userId }, select: { name: true, email: true } });
      if (bookingUser?.email) {
        sendBookingStatusEmail(
          { name: bookingUser.name, email: bookingUser.email },
          { title: updated.tour?.title ?? "Tour" },
          body.status as string,
          id
        );
      }
    }

    // B17 — Award loyalty points when booking marked as PAID (10 pts per €1)
    if (body.status === "PAID" && booking.status !== "PAID") {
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
