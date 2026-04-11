export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { errorResponse, successResponse } from '@/lib/api-utils';
import { availabilityQuerySchema, validateQuery } from '@/lib/validations';

type Params = { params: Promise<{ id: string }> };

// GET /api/tours/[id]/availability?from=YYYY-MM-DD&to=YYYY-MM-DD
export async function GET(req: NextRequest, { params }: Params) {
  try {
    const { id: tourId } = await params;

    const validation = validateQuery(availabilityQuerySchema, req.nextUrl.searchParams);
    if (!validation.success) return validation.response;

    const { from, to } = validation.data;
    const fromDate = new Date(from);
    const toDate = new Date(to);

    if (fromDate >= toDate) return errorResponse("'from' must be before 'to'", 400);
    // Max 90 days range to prevent abuse
    const diffDays = (toDate.getTime() - fromDate.getTime()) / (1000 * 60 * 60 * 24);
    if (diffDays > 90) return errorResponse('Date range cannot exceed 90 days', 400);

    const tour = await prisma.tour.findUnique({
      where: { id: tourId },
      select: { id: true, capacity: true, startDate: true, endDate: true },
    });
    if (!tour) return errorResponse('Tour not found', 404);

    // Fetch TourAvailability overrides in range
    const availabilityRecords = await prisma.tourAvailability.findMany({
      where: { tourId, date: { gte: fromDate, lte: toDate } },
    });

    // Fetch active CartReservations in range (not yet expired)
    const reservations = await prisma.cartReservation.findMany({
      where: {
        tourId,
        date: { gte: fromDate, lte: toDate },
        expiresAt: { gt: new Date() },
      },
      select: { date: true, slots: true },
    });

    // Build lookup maps
    const availMap = new Map(
      availabilityRecords.map((a) => [a.date.toISOString().split('T')[0], a])
    );

    // Sum held slots per date from CartReservations
    const heldMap = new Map<string, number>();
    for (const r of reservations) {
      const key = r.date.toISOString().split('T')[0];
      heldMap.set(key, (heldMap.get(key) ?? 0) + r.slots);
    }

    // Generate per-day availability within the requested range
    const result: {
      date: string;
      totalSlots: number;
      bookedSlots: number;
      heldSlots: number;
      availableSlots: number;
      isBlocked: boolean;
      note?: string | null;
      status: 'available' | 'limited' | 'soldout' | 'blocked';
    }[] = [];

    const cursor = new Date(fromDate);
    while (cursor <= toDate) {
      const dateKey = cursor.toISOString().split('T')[0];
      const avail = availMap.get(dateKey);
      const totalSlots = avail?.totalSlots ?? tour.capacity;
      const bookedSlots = avail?.bookedSlots ?? 0;
      const heldSlots = heldMap.get(dateKey) ?? 0;
      const isBlocked = avail?.isBlocked ?? false;
      const availableSlots = Math.max(0, totalSlots - bookedSlots - heldSlots);

      let status: 'available' | 'limited' | 'soldout' | 'blocked';
      if (isBlocked) status = 'blocked';
      else if (availableSlots === 0) status = 'soldout';
      else if (availableSlots <= 3) status = 'limited';
      else status = 'available';

      result.push({
        date: dateKey,
        totalSlots,
        bookedSlots,
        heldSlots,
        availableSlots,
        isBlocked,
        note: avail?.note ?? null,
        status,
      });

      cursor.setDate(cursor.getDate() + 1);
    }

    return successResponse({
      tourId,
      tourCapacity: tour.capacity,
      from,
      to,
      availability: result,
    });
  } catch (err) {
    console.error('AVAILABILITY_ERROR', err);
    return errorResponse('Internal server error', 500);
  }
}
