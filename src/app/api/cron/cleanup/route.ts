export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { log } from "@/lib/logger";

const CRON_SECRET = process.env.CRON_SECRET;

export async function POST(req: NextRequest) {
  // Security: only Coolify cron or admin with secret can access
  const authHeader = req.headers.get("authorization");
  if (!CRON_SECRET || authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const now = new Date();

    // 1) Expire PENDING bookings older than 2 hours
    const pendingCutoff = new Date(now.getTime() - 2 * 60 * 60 * 1000);
    const expiredBookings = await prisma.booking.updateMany({
      where: {
        status: "PENDING",
        paymentStatus: "PENDING",
        createdAt: { lt: pendingCutoff },
      },
      data: {
        status: "EXPIRED",
        paymentStatus: "EXPIRED",
      },
    });

    // 2) Clean up expired CartReservations
    const expiredReservations = await prisma.cartReservation.deleteMany({
      where: { expiresAt: { lt: now } },
    });

    const result = {
      expiredBookings: expiredBookings.count,
      cleanedReservations: expiredReservations.count,
      timestamp: now.toISOString(),
    };

    log("info", "CRON_CLEANUP_COMPLETE", { details: result });

    return NextResponse.json(result);
  } catch (err) {
    log("error", "CRON_CLEANUP_ERROR", { details: { error: String(err) } });
    return NextResponse.json({ error: "Cleanup failed" }, { status: 500 });
  }
}
