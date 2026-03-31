export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/api-utils";

// GET /api/tours/[id]/recommendations?type=similar|also_booked&limit=6
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { searchParams } = req.nextUrl;
  const type = searchParams.get("type") ?? "similar";
  const limit = Math.min(12, Math.max(1, parseInt(searchParams.get("limit") ?? "6")));

  const tour = await prisma.tour.findUnique({
    where: { id },
    select: { id: true, categoryId: true, locationId: true, price: true, durationHours: true },
  });

  if (!tour) return errorResponse("Tour not found", 404);

  const baseSelect = {
    id: true,
    title: true,
    slug: true,
    price: true,
    mainImage: true,
    rating: true,
    reviewCount: true,
    durationText: true,
    durationHours: true,
    currency: true,
    badge: true,
    categoryId: true,
    locationId: true,
  };

  if (type === "also_booked") {
    // Users who booked this tour also booked...
    const coBookings = await prisma.$queryRaw<{ tourId: string; freq: bigint }[]>`
      SELECT b2."tourId", COUNT(*) AS freq
      FROM "Booking" b1
      JOIN "Booking" b2 ON b1."userId" = b2."userId"
      WHERE b1."tourId" = ${id}
        AND b2."tourId" != ${id}
        AND b1.status = 'PAID'
        AND b2.status = 'PAID'
      GROUP BY b2."tourId"
      ORDER BY freq DESC
      LIMIT ${limit}
    `;

    if (coBookings.length === 0) {
      // Fallback to similar when no co-booking data
      const fallback = await prisma.tour.findMany({
        where: { id: { not: id }, status: "active" },
        select: baseSelect,
        take: limit,
        orderBy: { rating: "desc" },
      });
      return successResponse({ recommendations: fallback, type: "fallback" });
    }

    const tourIds = coBookings.map((r) => r.tourId);
    const tours = await prisma.tour.findMany({
      where: { id: { in: tourIds }, status: "active" },
      select: baseSelect,
    });

    // Preserve frequency order
    const ordered = tourIds
      .map((tid) => tours.find((t) => t.id === tid))
      .filter(Boolean);

    return successResponse({ recommendations: ordered, type: "also_booked" });
  }

  // Default: similar tours — scored by category, location, price range, duration
  const priceMin = tour.price * 0.7;
  const priceMax = tour.price * 1.3;
  const durationMin = (tour.durationHours ?? 4) * 0.5;
  const durationMax = (tour.durationHours ?? 4) * 1.5;

  const candidates = await prisma.tour.findMany({
    where: { id: { not: id }, status: "active" },
    select: { ...baseSelect, price: true, durationHours: true },
    take: 50,
    orderBy: { rating: "desc" },
  });

  const scored = candidates.map((t) => {
    let score = 0;
    if (t.categoryId && t.categoryId === tour.categoryId) score += 3;
    if (t.locationId && t.locationId === tour.locationId) score += 3;
    if (t.price >= priceMin && t.price <= priceMax) score += 2;
    if (t.durationHours && t.durationHours >= durationMin && t.durationHours <= durationMax) score += 1;
    return { ...t, _score: score };
  });

  scored.sort((a, b) => b._score - a._score || b.rating - a.rating);

  const recommendations = scored.slice(0, limit).map(({ _score: _, ...t }) => t);

  return successResponse({ recommendations, type: "similar" });
}
