import { prisma } from "@/lib/prisma";

type NotificationDelegate = {
  create: (args: unknown) => Promise<unknown>;
  update: (args: unknown) => Promise<unknown>;
  updateMany: (args: unknown) => Promise<unknown>;
  count: (args?: unknown) => Promise<number>;
  delete: (args: unknown) => Promise<unknown>;
  deleteMany: (args: unknown) => Promise<unknown>;
  findMany: (args: unknown) => Promise<unknown[]>;
};

function notificationDelegate(): NotificationDelegate | null {
  const delegate = (prisma as unknown as { notification?: NotificationDelegate }).notification;
  return delegate ?? null;
}

export interface CreateNotificationParams {
  userId: string;
  type:
    | "BOOKING_REMINDER"
    | "REVIEW_REQUEST"
    | "PROMO"
    | "SYSTEM"
    | "BOOKING_CONFIRMED"
    | "BOOKING_COMPLETED"
    | "REVIEW_SUBMITTED"
    | "POINTS_AWARDED";
  title: string;
  message: string;
  actionUrl?: string;
  bookingId?: string;
  tourId?: string;
  icon?: string;
}

/**
 * Create a notification for a user
 */
export async function createNotification({
  userId,
  type,
  title,
  message,
  actionUrl,
  bookingId,
  tourId,
  icon,
}: CreateNotificationParams) {
  const notification = notificationDelegate();
  if (!notification) return null;
  return notification.create({
    data: {
      userId,
      type,
      title,
      message,
      actionUrl,
      bookingId,
      tourId,
      icon,
    },
  });
}

/**
 * Mark notification as read
 */
export async function markNotificationAsRead(notificationId: string) {
  const notification = notificationDelegate();
  if (!notification) return null;
  return notification.update({
    where: { id: notificationId },
    data: {
      read: true,
      readAt: new Date(),
    },
  });
}

/**
 * Mark all notifications as read for a user
 */
export async function markAllNotificationsAsRead(userId: string) {
  const notification = notificationDelegate();
  if (!notification) return { count: 0 };
  return notification.updateMany({
    where: {
      userId,
      read: false,
    },
    data: {
      read: true,
      readAt: new Date(),
    },
  });
}

/**
 * Get user's unread notification count
 */
export async function getUnreadNotificationCount(userId: string) {
  const notification = notificationDelegate();
  if (!notification) return 0;
  return notification.count({
    where: {
      userId,
      read: false,
    },
  });
}

/**
 * Delete a notification
 */
export async function deleteNotification(notificationId: string) {
  const notification = notificationDelegate();
  if (!notification) return null;
  return notification.delete({
    where: { id: notificationId },
  });
}

/**
 * Delete all old notifications (older than 30 days)
 */
export async function deleteOldNotifications(daysOld: number = 30) {
  const notification = notificationDelegate();
  if (!notification) return { count: 0 };
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);

  return notification.deleteMany({
    where: {
      createdAt: {
        lt: cutoffDate,
      },
    },
  });
}

/**
 * Send booking reminder notification (24h before tour)
 */
export async function sendBookingReminder(bookingId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { tour: true },
  });

  if (!booking) return null;

  // Extract time from booking's tour date
  // Note: This is simplified - in real app would calculate actual tour time
  const tourTitle = booking.tour.title;

  return createNotification({
    userId: booking.userId,
    type: "BOOKING_REMINDER",
    title: "Tour Starting Soon! 🎉",
    message: `Your "${tourTitle}" tour starts tomorrow. Don't be late!`,
    actionUrl: `/bookings/${bookingId}`,
    bookingId,
    tourId: booking.tourId,
    icon: "bell",
  });
}

/**
 * Send review request notification (2h after tour)
 */
export async function sendReviewRequest(bookingId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { tour: true },
  });

  if (!booking) return null;

  return createNotification({
    userId: booking.userId,
    type: "REVIEW_REQUEST",
    title: "How Was Your Experience? 📝",
    message: `We'd love to hear about your ${booking.tour.title} tour experience. Share your review!`,
    actionUrl: `/tours/${booking.tourId}#reviews`,
    bookingId,
    tourId: booking.tourId,
    icon: "star",
  });
}

/**
 * Send points awarded notification
 */
export async function sendPointsAwardedNotification(
  userId: string,
  points: number,
  reason: string
) {
  return createNotification({
    userId,
    type: "POINTS_AWARDED",
    title: `🎁 ${points} Points Earned!`,
    message: `You've earned ${points} loyalty points. ${reason}`,
    actionUrl: "/profile/loyalty",
  });
}

/**
 * Get user's recent notifications (paginated)
 */
export async function getUserNotifications(
  userId: string,
  limit: number = 20,
  offset: number = 0
) {
  const notification = notificationDelegate();
  if (!notification) {
    return {
      notifications: [],
      pagination: {
        total: 0,
        limit,
        offset,
        hasMore: false,
      },
      unreadCount: 0,
    };
  }

  const [notifications, total] = await Promise.all([
    notification.findMany({
      where: { userId },
      select: {
        id: true,
        type: true,
        title: true,
        message: true,
        actionUrl: true,
        icon: true,
        read: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: offset,
    }),
    notification.count({ where: { userId } }),
  ]);

  const unreadCount = await getUnreadNotificationCount(userId);

  return {
    notifications,
    pagination: {
      total,
      limit,
      offset,
      hasMore: offset + limit < total,
    },
    unreadCount,
  };
}
