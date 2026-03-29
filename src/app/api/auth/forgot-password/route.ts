export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse, safeJsonParse, getClientIp } from "@/lib/api-utils";
import { forgotPasswordSchema, validateBody } from "@/lib/validations";
import { sendPasswordResetEmail } from "@/lib/email";
import { verifyCaptcha } from "@/lib/captcha";
import { log } from "@/lib/logger";

export async function POST(req: NextRequest) {
  try {
    const body = await safeJsonParse(req);
    if (!body) return errorResponse("Invalid JSON body", 400);

    const validation = validateBody(forgotPasswordSchema, body);
    if (!validation.success) return validation.response;

    const email = validation.data.email.trim().toLowerCase();

    // D2 — CAPTCHA verification
    if ((body as Record<string, unknown>).captchaToken) {
      const valid = await verifyCaptcha((body as Record<string, unknown>).captchaToken as string);
      if (!valid) return errorResponse("CAPTCHA verification failed", 400);
    } else if (process.env.HCAPTCHA_SECRET_KEY) {
      return errorResponse("CAPTCHA token is required", 400);
    }

    // Always return 200 to prevent email enumeration
    const user = await prisma.user.findUnique({ where: { email } });

    if (user) {
      // Invalidate existing unused tokens for this user
      await prisma.passwordReset.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      });

      // Generate secure token
      const token = randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await prisma.passwordReset.create({
        data: {
          userId: user.id,
          token,
          expiresAt,
        },
      });

      // Send email (non-blocking, failures are logged internally)
      sendPasswordResetEmail(email, token);

      log("info", "PASSWORD_RESET_REQUESTED", { userId: user.id, ip: getClientIp(req) });
    }

    return successResponse({
      message: "If an account with that email exists, a password reset link has been sent.",
    });
  } catch (err: unknown) {
    log("error", "FORGOT_PASSWORD_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}
