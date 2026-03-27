export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  verifyPassword,
  createToken,
  setSessionCookie,
} from "@/lib/auth";
import {
  errorResponse,
  successResponse,
  validateRequired,
  getClientIp,
} from "@/lib/api-utils";
import { log } from "@/lib/logger";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const missing = validateRequired(body, ["email", "password"]);
    if (missing) return errorResponse(`${missing} is required`, 400);

    const { email, password } = body;
    const ip = getClientIp(req);

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.password) {
      log("warn", "USER_LOGIN_FAILED", { ip, details: { email, reason: "invalid_credentials" } });
      return errorResponse("Invalid email or password", 401);
    }

    const valid = await verifyPassword(password, user.password);
    if (!valid) {
      log("warn", "USER_LOGIN_FAILED", { userId: user.id, ip, details: { email, reason: "wrong_password" } });
      return errorResponse("Invalid email or password", 401);
    }

    const token = await createToken(user);
    await setSessionCookie(token);

    log("info", "USER_LOGIN", { userId: user.id, ip });

    const { password: _, ...safeUser } = user;
    return successResponse({ user: safeUser, token });
  } catch (err: unknown) {
    log("error", "LOGIN_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}
