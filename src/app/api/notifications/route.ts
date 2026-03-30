export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, parsePagination } from "@/lib/api-utils";
import { log } from "@/lib/logger";

// GET /api/notifications — paginated notifications for current user
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const { limit, skip } = parsePagination(req.nextUrl.searchParams);
    const unreadOnly = req.nextUrl.searchParams.get("unreadOnly") === "true";

    const where = {
      userId: user.id,
      ...(unreadOnly ? { read: false } : {}),
    };

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: limit,
        skip,
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({ where: { userId: user.id, read: false } }),
    ]);

    return successResponse({ notifications, total, unreadCount });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log("error", "NOTIFICATIONS_LIST_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}

// DELETE /api/notifications — bulk delete all read notifications
export async function DELETE() {
  try {
    const user = await requireAuth();
    const { count } = await prisma.notification.deleteMany({
      where: { userId: user.id, read: true },
    });
    return successResponse({ deleted: count });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log("error", "NOTIFICATIONS_DELETE_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}
