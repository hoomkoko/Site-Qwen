import { describe, it, expect, vi, beforeEach } from 'vitest';

// ─── Mocks ────────────────────────────────────────────────────────────────────
vi.mock('../prisma', () => ({
  prisma: {
    emailQueue: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      updateMany: vi.fn(),
      update: vi.fn(),
      createMany: vi.fn(),
    },
    booking: {
      findMany: vi.fn().mockResolvedValue([]),
      findUnique: vi.fn(),
    },
    tour: {
      findFirst: vi.fn(),
    },
    cartItem: {
      findMany: vi.fn().mockResolvedValue([]),
      updateMany: vi.fn(),
    },
  },
}));

vi.mock('../email', () => ({
  sendEmail: vi.fn().mockResolvedValue(true),
  sendAbandonedCartEmail: vi.fn().mockResolvedValue(true),
}));

vi.mock('../logger', () => ({
  log: vi.fn(),
}));

vi.mock('../email-templates', () => ({
  bookingConfirmationTemplate: vi.fn(() => ({
    subject: 'Confirmation',
    html: '<p>confirmed</p>',
    text: 'confirmed',
  })),
  tourReminderTemplate: vi.fn(() => ({
    subject: 'Reminder',
    html: '<p>reminder</p>',
    text: 'reminder',
  })),
  tourThankYouTemplate: vi.fn(() => ({
    subject: 'Thanks',
    html: '<p>thanks</p>',
    text: 'thanks',
  })),
  crossSellTemplate: vi.fn(() => ({
    subject: 'Suggested',
    html: '<p>suggested</p>',
    text: 'suggested',
  })),
}));

import { processScheduledEmails, schedulePostBookingEmails } from '@/lib/email-scheduler';
import { prisma } from '@/lib/prisma';
import { sendEmail } from '@/lib/email';

// Access mocks via imported module (avoids hoisting issue)
const queueFindMany = prisma.emailQueue.findMany as ReturnType<typeof vi.fn>;
const queueUpdateMany = prisma.emailQueue.updateMany as ReturnType<typeof vi.fn>;
const queueUpdate = prisma.emailQueue.update as ReturnType<typeof vi.fn>;
const queueFindFirst = prisma.emailQueue.findFirst as ReturnType<typeof vi.fn>;
const queueCreateMany = prisma.emailQueue.createMany as ReturnType<typeof vi.fn>;
const bookingFindUnique = prisma.booking.findUnique as ReturnType<typeof vi.fn>;
const bookingFindMany = prisma.booking.findMany as ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.clearAllMocks();
  queueFindMany.mockResolvedValue([]);
  queueUpdateMany.mockResolvedValue({ count: 0 });
  bookingFindMany.mockResolvedValue([]);
});

// ─── processScheduledEmails ───────────────────────────────────────────────────

describe('processScheduledEmails', () => {
  it('returns zeros when nothing is pending', async () => {
    const result = await processScheduledEmails();
    expect(result).toEqual({ sent: 0, failed: 0, skipped: 0 });
  });

  it('atomically claims items via updateMany(pending → processing)', async () => {
    const result = await processScheduledEmails();
    expect(queueUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: 'pending' }),
        data: { status: 'processing' },
      })
    );
    expect(result).toBeDefined();
  });

  it('skips items with missing booking', async () => {
    queueFindMany.mockResolvedValueOnce([
      { id: 'q1', bookingId: 'b-missing', template: 'booking-confirmation', retryCount: 0 },
    ]);
    // Batch fetch returns empty (booking not found)
    bookingFindMany.mockResolvedValueOnce([]);

    const result = await processScheduledEmails();
    expect(result.skipped).toBe(1);
    expect(queueUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'q1' },
        data: expect.objectContaining({ status: 'failed' }),
      })
    );
  });

  it('sends email for a valid booking-confirmation item', async () => {
    queueFindMany.mockResolvedValueOnce([
      { id: 'q1', bookingId: 'b1', template: 'booking-confirmation', retryCount: 0 },
    ]);
    bookingFindMany.mockResolvedValueOnce([
      {
        id: 'b1',
        status: 'PAID',
        bookingDate: new Date(),
        bookingTime: '10:00',
        totalPrice: 500,
        tourId: 't1',
        user: { name: 'Ali', email: 'ali@test.com' },
        tour: { id: 't1', title: 'Bosphorus', slug: 'bosphorus', meetingInfo: null },
      },
    ]);

    const result = await processScheduledEmails();
    expect(result.sent).toBe(1);
    expect(sendEmail).toHaveBeenCalledTimes(1);
  });

  it('retries on failure and resets to pending if retryCount < MAX', async () => {
    queueFindMany.mockResolvedValueOnce([
      { id: 'q1', bookingId: 'b1', template: 'booking-confirmation', retryCount: 0 },
    ]);
    bookingFindMany.mockResolvedValueOnce([
      {
        id: 'b1',
        status: 'PAID',
        bookingDate: new Date(),
        bookingTime: '10:00',
        totalPrice: 500,
        tourId: 't1',
        user: { name: 'Ali', email: 'ali@test.com' },
        tour: { id: 't1', title: 'Bosphorus', slug: 'bosphorus', meetingInfo: null },
      },
    ]);
    (sendEmail as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('SMTP down'));

    const result = await processScheduledEmails();
    expect(result.failed).toBe(1);
    expect(queueUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'pending' }), // released back
      })
    );
  });
});

// ─── schedulePostBookingEmails ────────────────────────────────────────────────

describe('schedulePostBookingEmails', () => {
  it('creates 4 queue items for a valid booking', async () => {
    bookingFindUnique.mockResolvedValueOnce({
      bookingDate: new Date('2026-05-01'),
      status: 'PAID',
    });
    // Idempotency check: no existing email
    queueFindFirst.mockResolvedValueOnce(null);
    queueCreateMany.mockResolvedValueOnce({ count: 4 });

    await schedulePostBookingEmails('b1');
    expect(queueCreateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.arrayContaining([
          expect.objectContaining({ template: 'booking-confirmation' }),
          expect.objectContaining({ template: 'reminder-24h' }),
          expect.objectContaining({ template: 'thank-you' }),
          expect.objectContaining({ template: 'cross-sell' }),
        ]),
      })
    );
  });

  it('skips if booking has no date', async () => {
    bookingFindUnique.mockResolvedValueOnce({ bookingDate: null, status: 'PAID' });
    await schedulePostBookingEmails('b1');
    expect(queueCreateMany).not.toHaveBeenCalled();
  });

  it('is idempotent — skips if confirmation already scheduled', async () => {
    bookingFindUnique.mockResolvedValueOnce({
      bookingDate: new Date('2026-05-01'),
      status: 'PAID',
    });
    queueFindFirst.mockResolvedValueOnce({ id: 'existing' });
    await schedulePostBookingEmails('b1');
    expect(queueCreateMany).not.toHaveBeenCalled();
  });
});
