import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

let _middlewareJwtSecret: Uint8Array | null = null;
function getMiddlewareJwtSecret(): Uint8Array {
  if (!_middlewareJwtSecret) {
    _middlewareJwtSecret = new TextEncoder().encode(
      process.env.JWT_SECRET || "sealand-dev-secret-change-in-production"
    );
  }
  return _middlewareJwtSecret;
}
const COOKIE_NAME = "sealand_token";

const PROTECTED_PATHS = ["/profile"];
const ADMIN_PATHS = ["/admin"];

// ─── RATE LIMITING ──────────────────────────────────────────
const RATE_LIMIT_PATHS = [
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/change-password",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/api/contact",
  "/api/cart/abandoned",
  "/api/promo",
];
const RATE_LIMIT = 10; // max requests per window
const WINDOW_MS = 60 * 1000; // 1 minute

const MAX_MAP_SIZE = 10_000;
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function pruneExpiredEntries() {
  const now = Date.now();
  for (const [key, val] of rateLimitMap) {
    if (now > val.resetAt) rateLimitMap.delete(key);
  }
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();

  // Inline cleanup: prune expired entries when map grows too large
  if (rateLimitMap.size > MAX_MAP_SIZE) {
    pruneExpiredEntries();
  }

  const entry = rateLimitMap.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }

  entry.count++;
  if (entry.count > RATE_LIMIT) return true;
  return false;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // ─── Rate limit check for sensitive endpoints ─────────
  if (RATE_LIMIT_PATHS.some((p) => pathname.startsWith(p))) {
    const ip =
      req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    if (isRateLimited(ip)) {
      console.warn(JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "warn",
        event: "RATE_LIMIT_HIT",
        ip,
        details: { path: pathname },
      }));
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 }
      );
    }
  }

  // ─── Auth guards ──────────────────────────────────────

  const isProtected = PROTECTED_PATHS.some((p) => pathname.startsWith(p));
  const isAdmin = ADMIN_PATHS.some((p) => pathname.startsWith(p));

  if (!isProtected && !isAdmin) return NextResponse.next();

  const token = req.cookies.get(COOKIE_NAME)?.value;
  if (!token) {
    const loginUrl = new URL("/login", req.url);
    return NextResponse.redirect(loginUrl);
  }

  try {
    const { payload } = await jwtVerify(token, getMiddlewareJwtSecret());

    if (isAdmin && payload.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/login", req.url));
    }

    return NextResponse.next();
  } catch {
    // Invalid/expired token — clear cookie and redirect
    const response = NextResponse.redirect(new URL("/login", req.url));
    response.cookies.set(COOKIE_NAME, "", { maxAge: 0, path: "/" });
    return response;
  }
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/profile/:path*",
    "/api/auth/login",
    "/api/auth/register",
    "/api/auth/change-password",
    "/api/auth/forgot-password",
    "/api/auth/reset-password",
    "/api/contact",
    "/api/cart/abandoned",
    "/api/promo",
  ],
};
