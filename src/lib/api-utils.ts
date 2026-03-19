import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { prisma } from "./prisma";
import { log } from "./logger";

/** Standard JSON error response */
export function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

/** Standard JSON success response */
export function successResponse(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

/** Validate required fields — returns missing field name or null */
export function validateRequired(
  body: Record<string, unknown>,
  fields: string[]
): string | null {
  for (const field of fields) {
    const value = body[field];
    if (value === undefined || value === null || value === "") return field;
  }
  return null;
}

/** Simple email validation */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/** Password validation: min 8 chars, uppercase, lowercase, number */
export function isValidPassword(password: string): boolean {
  return (
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password)
  );
}

/** Slugify text */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

/** Parse pagination params from URL */
export function parsePagination(searchParams: URLSearchParams) {
  const rawPage = parseInt(searchParams.get("page") || "1");
  const rawLimit = parseInt(searchParams.get("limit") || "20");
  const page = Math.max(1, isNaN(rawPage) ? 1 : rawPage);
  const limit = Math.min(100, Math.max(1, isNaN(rawLimit) ? 20 : rawLimit));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

/** Safe JSON body parse — returns parsed body or null on invalid JSON */
export async function safeJsonParse(req: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

/** Safe date parse — returns Date or null for invalid inputs */
export function safeParseDate(value: unknown): Date | null {
  if (!value || typeof value !== "string") return null;
  const date = new Date(value);
  if (isNaN(date.getTime())) return null;
  return date;
}

/** Validate max length of string fields — returns field name exceeding limit or null */
export function validateMaxLength(
  body: Record<string, unknown>,
  limits: Record<string, number>
): string | null {
  for (const [field, maxLen] of Object.entries(limits)) {
    const value = body[field];
    if (typeof value === "string" && value.length > maxLen) return field;
  }
  return null;
}

/** Validate value against whitelist — returns true if valid */
export function isValidStatus(value: unknown, allowed: string[]): boolean {
  return typeof value === "string" && allowed.includes(value);
}

/** Generate unique slug with UUID suffix */
export function generateSlug(title: string): string {
  return slugify(title) + "-" + randomUUID().split("-")[0];
}

/** Handle Prisma unique constraint error (P2002) — returns 409 response or null */
export function handlePrismaUniqueError(err: unknown): NextResponse | null {
  if (
    err &&
    typeof err === "object" &&
    "code" in err &&
    (err as { code: string }).code === "P2002"
  ) {
    return errorResponse("A record with this value already exists", 409);
  }
  return null;
}

/** Log admin/system action to AuditLog table */
export async function logAudit(params: {
  userId: string;
  userEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: unknown;
  ip?: string;
}): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId,
        userEmail: params.userEmail,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId,
        metadata: params.metadata !== undefined ? (params.metadata as object) : undefined,
        ip: params.ip ?? null,
      },
    });
  } catch {
    // Audit logging should never break the main flow
    log("error", "AUDIT_LOG_FAILED", { details: { action: params.action } });
  }
}

/** Extract client IP from request headers */
export function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}
