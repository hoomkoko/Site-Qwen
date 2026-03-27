export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  createToken,
  setSessionCookie,
} from "@/lib/auth";
import {
  errorResponse,
  successResponse,
  validateRequired,
  isValidEmail,
  isValidPassword,
} from "@/lib/api-utils";
import { sendVerificationEmail } from "@/lib/email";
import { verifyCaptcha } from "@/lib/captcha";
import { log } from "@/lib/logger";
import { randomBytes } from "crypto";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const missing = validateRequired(body, ["name", "email", "password"]);
    if (missing) return errorResponse(`${missing} is required`, 400);

    const { name, email, password, captchaToken } = body;

    // Verify CAPTCHA
    if (captchaToken) {
      const valid = await verifyCaptcha(captchaToken);
      if (!valid) return errorResponse("CAPTCHA verification failed", 400);
    } else if (process.env.HCAPTCHA_SECRET_KEY) {
      return errorResponse("CAPTCHA token is required", 400);
    }

    if (!isValidEmail(email)) return errorResponse("Invalid email format", 400);
    if (!isValidPassword(password))
      return errorResponse(
        "Password must be at least 8 characters with uppercase, lowercase, and a number",
        400
      );

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return errorResponse("Email already registered", 409);

    const hashedPassword = await hashPassword(password);
    const verificationToken = randomBytes(32).toString("hex");
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword, verificationToken },
    });

    const token = await createToken(user);
    await setSessionCookie(token);

    const { password: _, verificationToken: __, ...safeUser } = user;

    log("info", "USER_REGISTER", { userId: user.id, details: { email } });

    // Send verification email (non-blocking)
    if (user.email) {
      sendVerificationEmail(user.email, verificationToken);
    }

    return successResponse({ user: safeUser, token }, 201);
  } catch (err: unknown) {
    log("error", "REGISTER_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}
