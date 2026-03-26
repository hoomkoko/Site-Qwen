export const dynamic = "force-dynamic";
import { requireAuth, verifyPassword, hashPassword } from "@/lib/auth";
import { AuthError } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  errorResponse,
  successResponse,
  safeJsonParse,
  isValidPassword,
  getClientIp,
} from "@/lib/api-utils";
import { NextRequest } from "next/server";
import { log } from "@/lib/logger";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();

    const body = await safeJsonParse(req);
    if (!body) return errorResponse("Invalid JSON body", 400);

    const { currentPassword, newPassword } = body as {
      currentPassword?: string;
      newPassword?: string;
    };

    if (!currentPassword || typeof currentPassword !== "string") {
      return errorResponse("Current password is required", 400);
    }
    if (!newPassword || typeof newPassword !== "string") {
      return errorResponse("New password is required", 400);
    }

    if (!isValidPassword(newPassword)) {
      return errorResponse(
        "New password must be at least 8 characters with uppercase, lowercase, and a number",
        400
      );
    }

    // Fetch user with password hash
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { password: true },
    });

    if (!dbUser?.password) {
      return errorResponse("Cannot change password for this account", 400);
    }

    // Verify current password
    const isValid = await verifyPassword(currentPassword, dbUser.password);
    if (!isValid) {
      log("warn", "AUTH_ERROR", { userId: user.id, ip: getClientIp(req), details: { reason: "wrong_current_password" } });
      return errorResponse("Current password is incorrect", 401);
    }

    // Hash and update new password
    const newHash = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: { password: newHash },
    });

    log("info", "PASSWORD_CHANGED", { userId: user.id, ip: getClientIp(req) });

    return successResponse({ message: "Password changed successfully" });
  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }
    return errorResponse("Internal server error", 500);
  }
}
