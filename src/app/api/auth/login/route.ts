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
} from "@/lib/api-utils";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const missing = validateRequired(body, ["email", "password"]);
    if (missing) return errorResponse(`${missing} is required`, 400);

    const { email, password } = body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.password)
      return errorResponse("Invalid email or password", 401);

    const valid = await verifyPassword(password, user.password);
    if (!valid) return errorResponse("Invalid email or password", 401);

    const token = await createToken(user);
    await setSessionCookie(token);

    const { password: _, ...safeUser } = user;
    return successResponse({ user: safeUser, token });
  } catch {
    return errorResponse("Internal server error", 500);
  }
}
