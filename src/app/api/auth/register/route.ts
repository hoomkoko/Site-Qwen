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
import { sendWelcomeEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const missing = validateRequired(body, ["name", "email", "password"]);
    if (missing) return errorResponse(`${missing} is required`, 400);

    const { name, email, password } = body;

    if (!isValidEmail(email)) return errorResponse("Invalid email format", 400);
    if (!isValidPassword(password))
      return errorResponse(
        "Password must be at least 8 characters with uppercase, lowercase, and a number",
        400
      );

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return errorResponse("Email already registered", 409);

    const hashedPassword = await hashPassword(password);
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword, emailVerified: new Date() },
    });

    const token = await createToken(user);
    await setSessionCookie(token);

    const { password: _, ...safeUser } = user;

    // Send welcome email (non-blocking)
    if (user.email) {
      sendWelcomeEmail({ name: user.name ?? "", email: user.email });
    }

    return successResponse({ user: safeUser, token }, 201);
  } catch {
    return errorResponse("Internal server error", 500);
  }
}
