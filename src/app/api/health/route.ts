export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { logApiTrace, startRequestTrace, withTraceHeaders } from "@/lib/api-utils";

const startTime = Date.now();

export async function GET(req: NextRequest) {
  const trace = startRequestTrace(req, "/api/health");
  const uptime = Math.floor((Date.now() - startTime) / 1000);
  const dbStartedAt = Date.now();

  try {
    await prisma.$queryRaw`SELECT 1`;
    const dbLatencyMs = Date.now() - dbStartedAt;

    const response = NextResponse.json({
      status: "ok",
      uptime,
      database: "connected",
      dbLatencyMs,
      timestamp: new Date().toISOString(),
    });
    logApiTrace(trace, { event: "API_HEALTH_CHECK", statusCode: 200, details: { uptime, dbLatencyMs } });
    return withTraceHeaders(response, trace);
  } catch {
    const response = NextResponse.json(
      {
        status: "degraded",
        uptime,
        database: "disconnected",
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
    logApiTrace(trace, { event: "API_HEALTH_CHECK", statusCode: 503, level: "error", details: { uptime } });
    return withTraceHeaders(response, trace);
  }
}
