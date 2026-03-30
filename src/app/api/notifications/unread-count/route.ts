export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import { requireAuth, AuthError } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { log } from "@/lib/logger";

// GET /api/notifications/unread-count — lightweight unread badge count
export async function GET() {
  try {
    const user = await requireAuth();
    const count = await prisma.notification.count({
      where: { userId: user.id, read: false },
    });
    return successResponse({ count });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log("error", "NOTIFICATION_UNREAD_COUNT_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}
