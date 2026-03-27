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

// D1 — Brute force protection: 5 failed attempts = 15 min lockout
const LOCKOUT_THRESHOLD = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
const failedAttempts = new Map<string, { count: number; lockedUntil: number }>();

function checkBruteForce(key: string): { locked: boolean; remainingMs: number } {
  const entry = failedAttempts.get(key);
  if (!entry) return { locked: false, remainingMs: 0 };
  if (entry.lockedUntil && Date.now() < entry.lockedUntil) {
    return { locked: true, remainingMs: entry.lockedUntil - Date.now() };
  }
  if (Date.now() >= (entry.lockedUntil || 0)) {
    failedAttempts.delete(key);
  }
  return { locked: false, remainingMs: 0 };
}

function recordFailedLogin(key: string) {
  const entry = failedAttempts.get(key) || { count: 0, lockedUntil: 0 };
  entry.count++;
  if (entry.count >= LOCKOUT_THRESHOLD) {
    entry.lockedUntil = Date.now() + LOCKOUT_DURATION_MS;
  }
  failedAttempts.set(key, entry);
  // Prune old entries
  if (failedAttempts.size > 5000) {
    const now = Date.now();
    for (const [k, v] of failedAttempts) {
      if (!v.lockedUntil || now > v.lockedUntil) failedAttempts.delete(k);
    }
  }
}

function clearFailedLogin(key: string) {
  failedAttempts.delete(key);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const missing = validateRequired(body, ["email", "password"]);
    if (missing) return errorResponse(`${missing} is required`, 400);

    const { email, password } = body;
    const ip = getClientIp(req);
    const bruteKey = `${ip}:${email}`;

    // D1 — Brute force check
    const { locked, remainingMs } = checkBruteForce(bruteKey);
    if (locked) {
      const mins = Math.ceil(remainingMs / 60000);
      log("warn", "LOGIN_LOCKED", { ip, details: { email, remainingMs } });
      return errorResponse(`Account temporarily locked. Try again in ${mins} minute(s).`, 429);
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.password) {
      recordFailedLogin(bruteKey);
      log("warn", "USER_LOGIN_FAILED", { ip, details: { email, reason: "invalid_credentials" } });
      return errorResponse("Invalid email or password", 401);
    }

    const valid = await verifyPassword(password, user.password);
    if (!valid) {
      recordFailedLogin(bruteKey);
      log("warn", "USER_LOGIN_FAILED", { userId: user.id, ip, details: { email, reason: "wrong_password" } });
      return errorResponse("Invalid email or password", 401);
    }

    clearFailedLogin(bruteKey);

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
