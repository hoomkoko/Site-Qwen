export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@/generated/prisma';
import { prisma } from '@/lib/prisma';
import { requireAuth, AuthError } from '@/lib/auth';

const mergeItemSchema = z.object({
  tourId: z.string().min(1),
  adultCount: z.coerce.number().int().nonnegative().default(1),
  childCount: z.coerce.number().int().nonnegative().default(0),
  infantCount: z.coerce.number().int().nonnegative().default(0),
  hours: z.coerce.number().int().nonnegative().default(0),
  pricingType: z.string().optional(),
  date: z.string().optional().nullable(),
  time: z.string().optional().nullable(),
  language: z.string().optional().nullable(),
  option: z
    .object({
      id: z.string().optional(),
      label: z.string().min(1),
      pricingType: z.string().optional(),
      price: z.number().nonnegative().optional(),
      childPrice: z.number().nonnegative().optional().nullable(),
      infantPrice: z.number().nonnegative().optional().nullable(),
      discountPct: z.number().min(0).max(100).optional().nullable(),
      cancellationHrs: z.number().int().nonnegative().optional().nullable(),
      scheduleSummary: z.string().optional().nullable(),
      capacitySummary: z.string().optional().nullable(),
      logisticsSummary: z.string().optional().nullable(),
      pickupEnabled: z.boolean().optional(),
      meetingPoint: z.string().optional().nullable(),
      languages: z.array(z.string()).optional(),
      travelerTypePricing: z.array(z.record(z.string(), z.unknown())).optional(),
      bookingQuestions: z
        .array(z.object({ question: z.string(), required: z.boolean().optional() }))
        .optional(),
      pickupGeofence: z.unknown().optional().nullable(),
    })
    .passthrough()
    .optional()
    .nullable(),
  addons: z.array(z.string()).optional(),
  bookingAnswers: z.record(z.string(), z.string()).optional(),
});

const mergeBodySchema = z.object({
  items: z.array(mergeItemSchema).min(1).max(50),
});

const TOUR_SELECT = {
  id: true,
  title: true,
  slug: true,
  price: true,
  mainImage: true,
  adultPrice: true,
  adultDiscount: true,
  childPrice: true,
  childDiscount: true,
  infantPrice: true,
  infantDiscount: true,
  basePriceDiscount: true,
  pricingType: true,
  durationText: true,
  currency: true,
} as const;

/**
 * POST /api/cart/merge
 * Batch-merge local cart items into the server cart in a single request.
 * For each item:
 *   - If a CartItem for the same tourId already exists, update counts.
 *   - Otherwise, create a new CartItem.
 * Returns the full cart after merge.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const raw = await req.json();
    const parsed = mergeBodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid payload', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { items } = parsed.data;

    // Fetch existing cart items for this user
    const existing = await prisma.cartItem.findMany({
      where: { userId: user.id },
      select: { id: true, tourId: true },
    });
    const existingByTourId = new Map(existing.map((e) => [e.tourId, e.id]));

    // Build batch operations
    const ops: Prisma.PrismaPromise<unknown>[] = [];
    for (const item of items) {
      const enrichedAnswers: Record<string, string> = { ...(item.bookingAnswers ?? {}) };
      if (item.pricingType) enrichedAnswers.__pricingType__ = item.pricingType;
      if (item.hours && item.hours > 0) enrichedAnswers.__hours__ = String(item.hours);

      const existingId = existingByTourId.get(item.tourId);
      if (existingId) {
        ops.push(
          prisma.cartItem.update({
            where: { id: existingId },
            data: {
              adultCount: Math.max(0, item.adultCount),
              childCount: Math.max(0, item.childCount),
              infantCount: Math.max(0, item.infantCount),
              option:
                item.option == null ? Prisma.JsonNull : (item.option as Prisma.InputJsonValue),
              addons: item.addons ?? [],
              bookingAnswers: enrichedAnswers,
            },
          })
        );
      } else {
        ops.push(
          prisma.cartItem.create({
            data: {
              userId: user.id,
              tourId: item.tourId,
              adultCount: Math.max(0, item.adultCount),
              childCount: Math.max(0, item.childCount),
              infantCount: Math.max(0, item.infantCount),
              date: item.date || null,
              time: item.time || null,
              language: item.language || null,
              option:
                item.option == null ? Prisma.JsonNull : (item.option as Prisma.InputJsonValue),
              addons: item.addons ?? [],
              bookingAnswers: enrichedAnswers,
            },
          })
        );
      }
    }

    // Execute all operations in a single transaction
    await prisma.$transaction(ops);

    // Return the full, refreshed cart
    const updatedItems = await prisma.cartItem.findMany({
      where: { userId: user.id },
      include: { tour: { select: TOUR_SELECT } },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ items: updatedItems });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
