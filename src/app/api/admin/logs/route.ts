export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, parsePagination } from "@/lib/api-utils";
import { readLogs, getLogEvents, getLogSummary } from "@/lib/logger";
import type { LogFilter } from "@/lib/logger";

// GET /api/admin/logs — admin only, reads system log file with filters
export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const { searchParams } = req.nextUrl;
    const { page, limit } = parsePagination(searchParams);

    const filter: LogFilter = {};
    const level = searchParams.get("level");
    if (level === "info" || level === "warn" || level === "error") {
      filter.level = level;
    }
    const event = searchParams.get("event");
    if (event) filter.event = event;
    const userId = searchParams.get("userId");
    if (userId) filter.userId = userId;
    const requestId = searchParams.get("requestId");
    if (requestId) filter.requestId = requestId;
    const method = searchParams.get("method");
    if (method) filter.method = method.toUpperCase();
    const route = searchParams.get("route");
    if (route) filter.route = route;
    const statusCode = searchParams.get("statusCode");
    if (statusCode) {
      const parsed = Number.parseInt(statusCode, 10);
      if (!Number.isNaN(parsed)) filter.statusCode = parsed;
    }
    const from = searchParams.get("from");
    if (from) filter.from = from;
    const to = searchParams.get("to");
    if (to) filter.to = to;
    const search = searchParams.get("search");
    if (search) filter.search = search;

    // If requesting available event types for filter dropdown
    if (searchParams.get("meta") === "events") {
      return successResponse({ events: getLogEvents() });
    }
    if (searchParams.get("meta") === "summary") {
      return successResponse({ summary: getLogSummary(filter) });
    }

    const { logs, total } = readLogs(filter, page, limit);

    return successResponse({
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }
    return errorResponse("Internal server error", 500);
  }
}
