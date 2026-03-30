export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { getLogSummary } from "@/lib/logger";

// GET /api/admin/observability — admin operational snapshot
export async function GET() {
  try {
    await requireAdmin();

    const [summary, pendingBookings, stalePendingPayments, pendingReviews, expiredReservations] = await Promise.all([
      Promise.resolve(getLogSummary()),
      prisma.booking.count({ where: { status: "PENDING" } }),
      prisma.booking.count({
        where: {
          paymentStatus: "PENDING",
          createdAt: { lt: new Date(Date.now() - 30 * 60 * 1000) },
        },
      }),
      prisma.review.count({ where: { status: "pending" } }),
      prisma.cartReservation.count({
        where: {
          expiresAt: { lt: new Date() },
        },
      }),
    ]);

    return successResponse({
      summary,
      backlogs: {
        pendingBookings,
        stalePendingPayments,
        pendingReviews,
        expiredReservations,
      },
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
