export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-utils";

// GET /api/admin/stats — admin dashboard overview
export async function GET() {
  try {
    await requireAdmin();

    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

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
      weeklyBookings,
      topBookedTours,
      topWishlistedTours,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.tour.count(),
      prisma.booking.count(),
      prisma.booking.count({ where: { status: "PENDING" } }),
      prisma.booking.aggregate({ where: { status: "PAID" }, _sum: { totalPrice: true } }),
      prisma.review.count(),
      prisma.review.count({ where: { status: { not: 'approved' } } }),
      prisma.post.count(),
      prisma.newsletter.count(),
      prisma.contactMessage.count({ where: { isRead: false } }),
      prisma.booking.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
      prisma.booking.groupBy({
        by: ["tourId"],
        _count: { tourId: true },
        orderBy: { _count: { tourId: "desc" } },
        take: 5,
      }),
      prisma.wishlist.groupBy({
        by: ["tourId"],
        _count: { tourId: true },
        orderBy: { _count: { tourId: "desc" } },
        take: 5,
      }),
    ]);

    // Monthly revenue for last 12 months (parallel)
    const monthlyRevenuePromises = Array.from({ length: 12 }, (_, idx) => {
      const i = 11 - idx;
      const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      return prisma.booking.aggregate({
        where: { status: "PAID", createdAt: { gte: start, lt: end } },
        _sum: { totalPrice: true },
      }).then((agg) => ({
        month: start.toLocaleDateString("en-US", { year: "numeric", month: "short" }),
        revenue: agg._sum.totalPrice ?? 0,
      }));
    });

    // Daily bookings for last 7 days (parallel)
    const dailyBookingsPromises = Array.from({ length: 7 }, (_, idx) => {
      const i = 6 - idx;
      const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i + 1);
      return prisma.booking.count({
        where: { createdAt: { gte: dayStart, lt: dayEnd } },
      }).then((count) => ({
        date: dayStart.toLocaleDateString("en-US", { weekday: "short" }),
        count,
      }));
    });

    const [monthlyRevenue, dailyBookings] = await Promise.all([
      Promise.all(monthlyRevenuePromises),
      Promise.all(dailyBookingsPromises),
    ]);

    // Resolve tour names for top lists
    const topBookedIds = topBookedTours.map((t) => t.tourId);
    const topWishlistedIds = topWishlistedTours.map((t) => t.tourId);
    const allIds = [...new Set([...topBookedIds, ...topWishlistedIds])];
    const tourNames = allIds.length > 0
      ? await prisma.tour.findMany({ where: { id: { in: allIds } }, select: { id: true, title: true } })
      : [];
    const nameMap = new Map(tourNames.map((t) => [t.id, t.title]));

    return successResponse({
      users: totalUsers,
      tours: totalTours,
      bookings: { total: totalBookings, pending: pendingBookings, lastWeek: weeklyBookings },
      revenue: totalRevenue._sum.totalPrice ?? 0,
      monthlyRevenue,
      dailyBookings,
      reviews: { total: totalReviews, pending: pendingReviews },
      posts: totalPosts,
      subscribers: totalSubscribers,
      unreadMessages,
      topBookedTours: topBookedTours.map((t) => ({
        tourId: t.tourId,
        title: nameMap.get(t.tourId) || "Unknown",
        count: t._count.tourId,
      })),
      topWishlistedTours: topWishlistedTours.map((t) => ({
        tourId: t.tourId,
        title: nameMap.get(t.tourId) || "Unknown",
        count: t._count.tourId,
      })),
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
