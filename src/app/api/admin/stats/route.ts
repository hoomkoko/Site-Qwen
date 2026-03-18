import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-utils";

// GET /api/admin/stats — admin dashboard overview
export async function GET() {
  try {
    await requireAdmin();

    const [
      totalUsers,
      totalTours,
      totalBookings,
      pendingBookings,
      totalRevenue,
      totalReviews,
      pendingReviews,
      totalPosts,
      totalSubscribers,
      unreadMessages,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.tour.count(),
      prisma.booking.count(),
      prisma.booking.count({ where: { status: "PENDING" } }),
      prisma.booking.aggregate({ where: { status: "PAID" }, _sum: { totalPrice: true } }),
      prisma.review.count(),
      prisma.review.count({ where: { isApproved: false } }),
      prisma.post.count(),
      prisma.newsletter.count(),
      prisma.contactMessage.count({ where: { isRead: false } }),
    ]);

    return successResponse({
      users: totalUsers,
      tours: totalTours,
      bookings: { total: totalBookings, pending: pendingBookings },
      revenue: totalRevenue._sum.totalPrice ?? 0,
      reviews: { total: totalReviews, pending: pendingReviews },
      posts: totalPosts,
      subscribers: totalSubscribers,
      unreadMessages,
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
