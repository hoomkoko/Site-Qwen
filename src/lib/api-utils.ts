import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { prisma } from './prisma';
import { log } from './logger';

export interface RequestTrace {
  requestId: string;
  route: string;
  method: string;
  ip: string;
  startedAt: number;
}

/** Standard JSON error response */
export function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

/** Standard JSON success response */
export function successResponse(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function startRequestTrace(req: NextRequest, route?: string): RequestTrace {
  return {
    requestId: req.headers.get('x-request-id') || randomUUID(),
    route: route || req.nextUrl.pathname,
    method: req.method,
    ip: getClientIp(req),
    startedAt: Date.now(),
  };
}

export function withTraceHeaders(response: NextResponse, trace: RequestTrace) {
  const durationMs = Date.now() - trace.startedAt;
  response.headers.set('x-request-id', trace.requestId);
  response.headers.set('Server-Timing', `app;dur=${durationMs}`);
  return response;
}

export function logApiTrace(
  trace: RequestTrace,
  params: {
    event: string;
    statusCode: number;
    level?: 'info' | 'warn' | 'error';
    userId?: string;
    details?: unknown;
  }
) {
  const durationMs = Date.now() - trace.startedAt;
  const level =
    params.level ||
    (params.statusCode >= 500 ? 'error' : params.statusCode >= 400 ? 'warn' : 'info');

  log(level, params.event, {
    userId: params.userId,
    ip: trace.ip,
    requestId: trace.requestId,
    method: trace.method,
    route: trace.route,
    statusCode: params.statusCode,
    durationMs,
    details: params.details,
  });

  if (durationMs >= 1000) {
    log(durationMs >= 3000 ? 'error' : 'warn', 'API_SLOW_REQUEST', {
      userId: params.userId,
      ip: trace.ip,
      requestId: trace.requestId,
      method: trace.method,
      route: trace.route,
      statusCode: params.statusCode,
      durationMs,
      details: params.details,
    });
  }
}

/** Slugify text */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

/** Parse pagination params from URL */
export function parsePagination(searchParams: URLSearchParams) {
  const rawPage = parseInt(searchParams.get('page') || '1');
  const rawLimit = parseInt(searchParams.get('limit') || '20');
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
  if (!value || typeof value !== 'string') return null;
  const date = new Date(value);
  if (isNaN(date.getTime())) return null;
  return date;
}

/** Generate unique slug with UUID suffix */
export function generateSlug(title: string): string {
  return slugify(title) + '-' + randomUUID().split('-')[0];
}

/** Handle Prisma unique constraint error (P2002) — returns 409 response or null */
export function handlePrismaUniqueError(err: unknown): NextResponse | null {
  if (
    err &&
    typeof err === 'object' &&
    'code' in err &&
    (err as { code: string }).code === 'P2002'
  ) {
    return errorResponse('A record with this value already exists', 409);
  }
  return null;
}

/** Detect Prisma/driver errors caused by an unreachable database host or timeout */
export function isDatabaseUnavailableError(err: unknown): boolean {
  if (!err || typeof err !== 'object') {
    return false;
  }

  const code = 'code' in err ? String((err as { code?: unknown }).code ?? '') : '';
  const message = 'message' in err ? String((err as { message?: unknown }).message ?? '') : '';

  if (code === 'P1001' || code === 'P1017') {
    return true;
  }

  return /can't reach database server|connection timeout|connection terminated|timed out|econnrefused|getaddrinfo|enotfound/i.test(
    message
  );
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
    log('error', 'AUDIT_LOG_FAILED', { details: { action: params.action } });
  }
}

/** Extract client IP from request headers */
export function getClientIp(req: NextRequest): string {
  return (
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown'
  );
}

/** Iyzico only accepts IPv4 — strip IPv6 wrappers or fall back to 127.0.0.1 */
export function sanitizeIpForIyzico(ip: string): string {
  if (!ip || ip === 'unknown') return '127.0.0.1';
  if (ip === '::1') return '127.0.0.1';
  // IPv4-mapped IPv6: ::ffff:192.168.1.1 → 192.168.1.1
  const ipv4Mapped = ip.match(/^::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/);
  if (ipv4Mapped) return ipv4Mapped[1];
  // Valid IPv4
  if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(ip)) return ip;
  return '127.0.0.1';
}
