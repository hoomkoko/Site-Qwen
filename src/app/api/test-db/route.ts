export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";

export async function GET() {
  try {
    await requireAdmin();
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    throw e;
  }

  const [tourCount, postCount, bookingCount] = await Promise.all([
    prisma.tour.count(),
    prisma.post.count(),
    prisma.booking.count(),
  ]);

  return NextResponse.json({
    status: "ok",
    db: "connected",
    counts: { tours: tourCount, posts: postCount, bookings: bookingCount },
  });
}
