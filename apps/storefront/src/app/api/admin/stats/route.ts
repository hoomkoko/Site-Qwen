export const dynamic = 'force-dynamic';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, isDatabaseUnavailableError, successResponse } from '@/lib/api-utils';

function buildDegradedStatsResponse() {
  return {
    degraded: true,
    degradedReason: 'database_unavailable',
    degradedMessage:
      'The database could not be reached, so live dashboard metrics are temporarily unavailable.',
    users: 0,
    tours: { total: 0, active: 0, draft: 0 },
    bookings: { total: 0, pending: 0, today: 0, lastWeek: 0, lastThirtyDays: 0 },
    revenue: 0,
    monthlyRevenue: [],
    dailyBookings: [],
    reviews: { total: 0, pending: 0 },
    posts: { total: 0, published: 0, draft: 0 },
    subscribers: { total: 0, growthLastThirtyDays: 0 },
    unreadMessages: 0,
    attentionQueue: {
      pendingBookings: 0,
      unreadMessages: 0,
      pendingReviews: 0,
      failedPaymentCount: 0,
      refundQueueCount: 0,
      suspiciousPayments: 0,
      toursMissingMedia: 0,
      toursMissingSlug: 0,
      toursMissingHighlights: 0,
      draftPostsNeedingAttention: 0,
    },
    qualityChecks: {
      toursMissingMedia: 0,
      toursMissingSlug: 0,
      toursMissingHighlights: 0,
    },
    bookingSourceDistribution: [],
    topBookedTours: [],
    topRevenueTours: [],
    topWishlistedTours: [],
    conversionFunnel: [],
    emailQueue: {
      pending: 0,
      failed: 0,
      scheduledNext24Hours: 0,
    },
    externalReviews: {
      total: 0,
      recentSyncCount: 0,
      sources: [],
    },
    recentlyEditedContent: {
      tours: [],
      posts: [],
    },
  };
}

// GET /api/admin/stats — admin dashboard overview
export async function GET() {
  try {
    await requireAdminCapability('dashboard:view');

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      activeTours,
      draftTours,
      totalBookings,
      pendingBookings,
      totalRevenue,
      totalReviews,
      pendingReviews,
      publishedPosts,
      draftPosts,
      totalSubscribers,
      subscriberGrowthLast30Days,
      unreadMessages,
      bookingsToday,
      weeklyBookings,
      monthlyBookings,
      failedPaymentCount,
      refundQueueCount,
      suspiciousPayments,
      toursMissingMedia,
      toursMissingSlug,
      toursMissingHighlights,
      draftPostsNeedingAttention,
      topBookedTours,
      topRevenueTours,
      topWishlistedTours,
      bookingSourceRows,
      recentlyEditedTours,
      recentlyEditedPosts,
      wishlistCount,
      cartItemsLastThirtyDays,
      bookingsCreatedLastThirtyDays,
      paidBookingsLastThirtyDays,
      pendingEmailQueue,
      failedEmailQueue,
      emailQueueNext24Hours,
      externalReviewsTotal,
      externalReviewsRecent,
      externalReviewSources,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.tour.count({ where: { status: 'active' } }),
      prisma.tour.count({ where: { status: { in: ['draft', 'inactive'] } } }),
      prisma.booking.count(),
      prisma.booking.count({ where: { status: 'PENDING' } }),
      prisma.booking.aggregate({ where: { status: 'PAID' }, _sum: { totalPrice: true } }),
      prisma.review.count(),
      prisma.review.count({ where: { status: { not: 'approved' } } }),
      prisma.post.count({ where: { status: 'published' } }),
      prisma.post.count({ where: { status: { in: ['draft', 'trashed'] } } }),
      prisma.newsletter.count(),
      prisma.newsletter.count({ where: { subscribedAt: { gte: thirtyDaysAgo } } }),
      prisma.contactMessage.count({ where: { isRead: false } }),
      prisma.booking.count({ where: { createdAt: { gte: startOfToday } } }),
      prisma.booking.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
      prisma.booking.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      prisma.booking.count({ where: { paymentStatus: 'FAILED' } }),
      prisma.refund.count({ where: { status: 'PENDING' } }),
      prisma.fraudEvent.count(),
      prisma.tour.count({
        where: {
          OR: [{ mainImage: null }, { gallery: { isEmpty: true } }],
        },
      }),
      prisma.tour.count({ where: { OR: [{ slug: null }, { slug: '' }] } }),
      prisma.tour.count({ where: { highlights: { isEmpty: true } } }),
      prisma.post.count({ where: { status: 'draft', updatedAt: { gte: thirtyDaysAgo } } }),
      prisma.booking.groupBy({
        by: ['tourId'],
        _count: { tourId: true },
        orderBy: { _count: { tourId: 'desc' } },
        take: 5,
      }),
      prisma.booking.groupBy({
        by: ['tourId'],
        where: { status: 'PAID' },
        _sum: { totalPrice: true },
        orderBy: { _sum: { totalPrice: 'desc' } },
        take: 5,
      }),
      prisma.wishlist.groupBy({
        by: ['tourId'],
        _count: { tourId: true },
        orderBy: { _count: { tourId: 'desc' } },
        take: 5,
      }),
      prisma.booking.findMany({
        select: { sourceCartItemId: true, promoCode: true },
        where: { createdAt: { gte: thirtyDaysAgo } },
      }),
      prisma.tour.findMany({
        orderBy: { updatedAt: 'desc' },
        take: 5,
        select: { id: true, title: true, updatedAt: true, status: true },
      }),
      prisma.post.findMany({
        orderBy: { updatedAt: 'desc' },
        take: 5,
        select: { id: true, title: true, slug: true, updatedAt: true, status: true },
      }),
      prisma.wishlist.count(),
      prisma.cartItem.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      prisma.booking.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      prisma.booking.count({
        where: {
          createdAt: { gte: thirtyDaysAgo },
          paymentStatus: 'PAID',
        },
      }),
      prisma.emailQueue.count({ where: { status: 'PENDING' } }),
      prisma.emailQueue.count({ where: { status: 'FAILED' } }),
      prisma.emailQueue.count({
        where: {
          status: 'PENDING',
          scheduledFor: {
            gte: now,
            lt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
          },
        },
      }),
      prisma.externalReview.count(),
      prisma.externalReview.count({ where: { syncedAt: { gte: thirtyDaysAgo } } }),
      prisma.externalReview.groupBy({
        by: ['source'],
        _count: { source: true },
        orderBy: { _count: { source: 'desc' } },
      }),
    ]);

    // Monthly revenue for last 12 months (parallel)
    const monthlyRevenuePromises = Array.from({ length: 12 }, (_, idx) => {
      const i = 11 - idx;
      const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      return prisma.booking
        .aggregate({
          where: { status: 'PAID', createdAt: { gte: start, lt: end } },
          _sum: { totalPrice: true },
        })
        .then((agg) => ({
          month: start.toLocaleDateString('en-US', { year: 'numeric', month: 'short' }),
          revenue: agg._sum.totalPrice ?? 0,
        }));
    });

    // Daily bookings for last 7 days (parallel)
    const dailyBookingsPromises = Array.from({ length: 7 }, (_, idx) => {
      const i = 6 - idx;
      const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i + 1);
      return prisma.booking
        .count({
          where: { createdAt: { gte: dayStart, lt: dayEnd } },
        })
        .then((count) => ({
          date: dayStart.toLocaleDateString('en-US', { weekday: 'short' }),
          count,
        }));
    });

    const [monthlyRevenue, dailyBookings] = await Promise.all([
      Promise.all(monthlyRevenuePromises),
      Promise.all(dailyBookingsPromises),
    ]);

    // Resolve tour names for top lists
    const topBookedIds = topBookedTours.map((t) => t.tourId);
    const topRevenueIds = topRevenueTours.map((t) => t.tourId);
    const topWishlistedIds = topWishlistedTours.map((t) => t.tourId);
    const allIds = [...new Set([...topBookedIds, ...topRevenueIds, ...topWishlistedIds])];
    const tourNames =
      allIds.length > 0
        ? await prisma.tour.findMany({
            where: { id: { in: allIds } },
            select: { id: true, title: true },
          })
        : [];
    const nameMap = new Map(tourNames.map((t) => [t.id, t.title]));

    const bookingSourceCounts = bookingSourceRows.reduce<Record<string, number>>(
      (accumulator, booking) => {
        const channel = booking.sourceCartItemId ? 'Cart' : booking.promoCode ? 'Promo' : 'Direct';
        accumulator[channel] = (accumulator[channel] ?? 0) + 1;
        return accumulator;
      },
      {}
    );

    return successResponse({
      users: totalUsers,
      tours: { total: activeTours + draftTours, active: activeTours, draft: draftTours },
      bookings: {
        total: totalBookings,
        pending: pendingBookings,
        today: bookingsToday,
        lastWeek: weeklyBookings,
        lastThirtyDays: monthlyBookings,
      },
      revenue: totalRevenue._sum.totalPrice ?? 0,
      monthlyRevenue,
      dailyBookings,
      reviews: { total: totalReviews, pending: pendingReviews },
      posts: { total: publishedPosts + draftPosts, published: publishedPosts, draft: draftPosts },
      subscribers: { total: totalSubscribers, growthLastThirtyDays: subscriberGrowthLast30Days },
      unreadMessages,
      attentionQueue: {
        pendingBookings,
        unreadMessages,
        pendingReviews,
        failedPaymentCount,
        refundQueueCount,
        suspiciousPayments,
        toursMissingMedia,
        toursMissingSlug,
        toursMissingHighlights,
        draftPostsNeedingAttention,
      },
      qualityChecks: {
        toursMissingMedia,
        toursMissingSlug,
        toursMissingHighlights,
      },
      bookingSourceDistribution: Object.entries(bookingSourceCounts).map(([channel, count]) => ({
        channel,
        count,
      })),
      topBookedTours: topBookedTours.map((t) => ({
        tourId: t.tourId,
        title: nameMap.get(t.tourId) || 'Unknown',
        count: t._count.tourId,
      })),
      topRevenueTours: topRevenueTours.map((t) => ({
        tourId: t.tourId,
        title: nameMap.get(t.tourId) || 'Unknown',
        revenue: t._sum.totalPrice ?? 0,
      })),
      topWishlistedTours: topWishlistedTours.map((t) => ({
        tourId: t.tourId,
        title: nameMap.get(t.tourId) || 'Unknown',
        count: t._count.tourId,
      })),
      conversionFunnel: [
        {
          label: 'Wishlists',
          count: wishlistCount,
          conversionRate: 100,
        },
        {
          label: 'Cart starts',
          count: cartItemsLastThirtyDays,
          conversionRate:
            wishlistCount > 0
              ? Number(((cartItemsLastThirtyDays / wishlistCount) * 100).toFixed(1))
              : null,
        },
        {
          label: 'Bookings created',
          count: bookingsCreatedLastThirtyDays,
          conversionRate:
            cartItemsLastThirtyDays > 0
              ? Number(((bookingsCreatedLastThirtyDays / cartItemsLastThirtyDays) * 100).toFixed(1))
              : null,
        },
        {
          label: 'Paid bookings',
          count: paidBookingsLastThirtyDays,
          conversionRate:
            bookingsCreatedLastThirtyDays > 0
              ? Number(
                  ((paidBookingsLastThirtyDays / bookingsCreatedLastThirtyDays) * 100).toFixed(1)
                )
              : null,
        },
      ],
      emailQueue: {
        pending: pendingEmailQueue,
        failed: failedEmailQueue,
        scheduledNext24Hours: emailQueueNext24Hours,
      },
      externalReviews: {
        total: externalReviewsTotal,
        recentSyncCount: externalReviewsRecent,
        sources: externalReviewSources.map((entry) => ({
          source: entry.source,
          count: entry._count.source,
        })),
      },
      recentlyEditedContent: {
        tours: recentlyEditedTours,
        posts: recentlyEditedPosts,
      },
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    if (isDatabaseUnavailableError(err)) {
      return successResponse(buildDegradedStatsResponse());
    }
    return errorResponse('Internal server error', 500);
  }
}
