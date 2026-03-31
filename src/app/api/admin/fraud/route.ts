export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";

// GET /api/admin/fraud?days=7
export async function GET(req: NextRequest) {
  const adminCheck = await requireAdmin();
  if (adminCheck instanceof Response) return adminCheck;

  const daysParam = req.nextUrl.searchParams.get("days");
  const days = Math.min(Math.max(parseInt(daysParam ?? "7", 10) || 7, 1), 90);
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [events, totalCount, blockedCount, flaggedCount, byAction] = await Promise.all([
    prisma.fraudEvent.findMany({
      where: { createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.fraudEvent.count({ where: { createdAt: { gte: since } } }),
    prisma.fraudEvent.count({ where: { createdAt: { gte: since }, blocked: true } }),
    prisma.fraudEvent.count({ where: { createdAt: { gte: since }, blocked: false, riskScore: { gte: 30 } } }),
    prisma.fraudEvent.groupBy({
      by: ["action"],
      where: { createdAt: { gte: since } },
      _count: { _all: true },
      orderBy: { _count: { action: "desc" } },
    }),
  ]);

  const topIps = await prisma.fraudEvent.groupBy({
    by: ["ip"],
    where: { createdAt: { gte: since } },
    _count: { _all: true },
    orderBy: { _count: { ip: "desc" } },
    take: 10,
  });

  return successResponse({
    stats: {
      days,
      total: totalCount,
      blocked: blockedCount,
      flagged: flaggedCount,
      byAction: byAction.map((row) => ({ action: row.action, count: row._count._all })),
      topIps: topIps.map((row) => ({ ip: row.ip, count: row._count._all })),
    },
    events,
  });
}
