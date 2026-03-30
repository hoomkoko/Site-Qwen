import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { log } from "@/lib/logger";
import {
  bookingConfirmationTemplate,
  tourReminderTemplate,
  tourThankYouTemplate,
  crossSellTemplate,
} from "@/lib/email-templates";

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
const MAX_RETRIES = 3;

/**
 * Schedule all 4 post-booking emails for a given booking.
 * Should be called once a booking is confirmed (status = PAID).
 * Idempotent: skips if emails already scheduled for this booking.
 */
export async function schedulePostBookingEmails(bookingId: string): Promise<void> {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: { bookingDate: true, status: true },
  });

  if (!booking || !booking.bookingDate) {
    log("warn", "EMAIL_SCHEDULE_SKIP", { details: { bookingId, reason: "No booking date" } });
    return;
  }

  // Idempotency guard
  const existing = await prisma.emailQueue.findFirst({
    where: { bookingId, template: "booking-confirmation" },
  });
  if (existing) return;

  const tourDate = booking.bookingDate;
  const now = new Date();

  await prisma.emailQueue.createMany({
    data: [
      {
        bookingId,
        template: "booking-confirmation",
        scheduledFor: now,
      },
      {
        bookingId,
        template: "reminder-24h",
        scheduledFor: new Date(tourDate.getTime() - 24 * 60 * 60 * 1000),
      },
      {
        bookingId,
        template: "thank-you",
        scheduledFor: new Date(tourDate.getTime() + 2 * 60 * 60 * 1000),
      },
      {
        bookingId,
        template: "cross-sell",
        scheduledFor: new Date(tourDate.getTime() + 7 * 24 * 60 * 60 * 1000),
      },
    ],
    skipDuplicates: true,
  });

  log("info", "EMAIL_SCHEDULED", {
    details: { bookingId, tourDate: tourDate.toISOString() },
  });
}

/**
 * Process all due emails in the queue (batch of 50).
 * Designed to be called by a cron job or admin trigger endpoint.
 * Returns counts of sent / failed / skipped items.
 */
export async function processScheduledEmails(): Promise<{
  sent: number;
  failed: number;
  skipped: number;
}> {
  const now = new Date();

  const pendingItems = await prisma.emailQueue.findMany({
    where: {
      status: "pending",
      scheduledFor: { lte: now },
      retryCount: { lt: MAX_RETRIES },
    },
    take: 50,
    orderBy: { scheduledFor: "asc" },
  });

  let sent = 0;
  let failed = 0;
  let skipped = 0;

  for (const item of pendingItems) {
    try {
      const booking = await prisma.booking.findUnique({
        where: { id: item.bookingId },
        include: {
          user: { select: { name: true, email: true } },
          tour: { select: { id: true, title: true, slug: true, meetingInfo: true } },
        },
      });

      if (!booking) {
        await prisma.emailQueue.update({
          where: { id: item.id },
          data: { status: "failed", failureReason: "Booking not found", sentAt: now },
        });
        skipped++;
        continue;
      }

      if (booking.status === "CANCELLED") {
        await prisma.emailQueue.update({
          where: { id: item.id },
          data: { status: "failed", failureReason: "Booking cancelled", sentAt: now },
        });
        skipped++;
        continue;
      }

      if (!booking.user.email) {
        await prisma.emailQueue.update({
          where: { id: item.id },
          data: { status: "failed", failureReason: "User has no email", sentAt: now },
        });
        skipped++;
        continue;
      }

      const guestName = booking.user.name || "Misafir";
      const tourDate = booking.bookingDate || new Date();
      const tourTime = booking.bookingTime || "";
      const bookingCode = `SL-${booking.id.slice(-8).toUpperCase()}`;
      const tourUrl = `${BASE_URL}/tours/${booking.tour.slug || booking.tourId}`;
      const cancelUrl = `${BASE_URL}/profile?tab=bookings`;
      const reviewUrl = `${BASE_URL}/profile?tab=bookings&review=${booking.id}`;
      const meetingInfo = booking.tour.meetingInfo as { address?: string } | null;
      const meetingPoint = meetingInfo?.address || "Detaylar için lütfen iletişime geçin";

      let template;

      switch (item.template) {
        case "booking-confirmation":
          template = bookingConfirmationTemplate({
            guestName,
            tourTitle: booking.tour.title,
            tourDate,
            tourTime,
            meetingPoint,
            totalPrice: booking.totalPrice,
            bookingId: booking.id,
            bookingCode,
            tourUrl,
          });
          break;

        case "reminder-24h":
          template = tourReminderTemplate({
            guestName,
            tourTitle: booking.tour.title,
            tourDate,
            tourTime,
            meetingPoint,
            bookingCode,
            cancelUrl,
          });
          break;

        case "thank-you":
          template = tourThankYouTemplate({
            guestName,
            tourTitle: booking.tour.title,
            reviewUrl,
            loyaltyPoints: 50,
          });
          break;

        case "cross-sell": {
          const suggestedTour = await prisma.tour.findFirst({
            where: { id: { not: booking.tourId }, status: "active" },
            select: { id: true, title: true, slug: true, description: true, price: true },
          });

          if (!suggestedTour) {
            await prisma.emailQueue.update({
              where: { id: item.id },
              data: { status: "failed", failureReason: "No suggested tour found", sentAt: now },
            });
            skipped++;
            continue;
          }

          template = crossSellTemplate({
            guestName,
            previousTourTitle: booking.tour.title,
            suggestedTour: {
              title: suggestedTour.title,
              description: suggestedTour.description || "",
              price: suggestedTour.price,
              url: `${BASE_URL}/tours/${suggestedTour.slug || suggestedTour.id}`,
            },
          });
          break;
        }

        default:
          await prisma.emailQueue.update({
            where: { id: item.id },
            data: { status: "failed", failureReason: `Unknown template: ${item.template}`, sentAt: now },
          });
          skipped++;
          continue;
      }

      await sendEmail({
        to: booking.user.email,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });

      await prisma.emailQueue.update({
        where: { id: item.id },
        data: { status: "sent", sentAt: now },
      });

      sent++;
    } catch (err) {
      failed++;
      const newRetryCount = item.retryCount + 1;
      await prisma.emailQueue.update({
        where: { id: item.id },
        data: {
          status: newRetryCount >= MAX_RETRIES ? "failed" : "pending",
          retryCount: { increment: 1 },
          failureReason: String(err),
        },
      });
      log("error", "EMAIL_PROCESS_FAILED", {
        details: { queueId: item.id, template: item.template, error: String(err) },
      });
    }
  }

  log("info", "EMAIL_PROCESS_COMPLETE", { details: { sent, failed, skipped } });
  return { sent, failed, skipped };
}

// Kept for backwards-compat (was in original stub)
export function startEmailScheduler() {
  // Not used — emails are processed on-demand via POST /api/admin/process-emails
}
