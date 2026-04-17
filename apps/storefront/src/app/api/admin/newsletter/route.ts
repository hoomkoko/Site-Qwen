export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  getClientIp,
  logAudit,
  parsePagination,
  safeJsonParse,
  successResponse,
} from '@/lib/api-utils';

function getDomain(email: string) {
  return email.split('@')[1]?.toLowerCase() || 'unknown';
}

export async function GET(req: NextRequest) {
  try {
    await requireAdminCapability('newsletter:read');

    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
    const query = req.nextUrl.searchParams.get('q')?.trim().toLowerCase() ?? '';
    const recency = req.nextUrl.searchParams.get('recency') ?? 'all';
    const now = Date.now();

    const [subscribers, suppressionLogs] = await Promise.all([
      prisma.newsletter.findMany({
        orderBy: { subscribedAt: 'desc' },
      }),
      prisma.auditLog.findMany({
        where: { targetType: 'Newsletter', action: 'SUPPRESS_NEWSLETTER_EMAIL' },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const suppressedEmails = Array.from(
      new Set(
        suppressionLogs
          .map((log) => {
            const metadata = (log.metadata ?? {}) as Record<string, unknown>;
            return typeof metadata.email === 'string' ? metadata.email.toLowerCase() : null;
          })
          .filter((value): value is string => Boolean(value))
      )
    );

    const filteredSubscribers = subscribers
      .map((subscriber) => ({
        ...subscriber,
        state: 'subscribed' as const,
        source: 'website',
        segment:
          now - new Date(subscriber.subscribedAt).getTime() <= 30 * 24 * 60 * 60 * 1000
            ? 'recent'
            : 'core',
        domain: getDomain(subscriber.email),
      }))
      .filter((subscriber) => {
        const subscribedAt = new Date(subscriber.subscribedAt).getTime();

        if (recency === '30d' && now - subscribedAt > 30 * 24 * 60 * 60 * 1000) {
          return false;
        }

        if (recency === '90d' && now - subscribedAt > 90 * 24 * 60 * 60 * 1000) {
          return false;
        }

        if (!query) {
          return true;
        }

        return subscriber.email.toLowerCase().includes(query);
      });

    const domainCounts = filteredSubscribers.reduce<Record<string, number>>((accumulator, item) => {
      accumulator[item.domain] = (accumulator[item.domain] ?? 0) + 1;
      return accumulator;
    }, {});

    return successResponse({
      subscribers: filteredSubscribers.slice(skip, skip + limit),
      pagination: {
        page,
        limit,
        total: filteredSubscribers.length,
        totalPages: Math.ceil(filteredSubscribers.length / limit),
      },
      counts: {
        total: subscribers.length,
        recent30Days: subscribers.filter(
          (subscriber) =>
            now - new Date(subscriber.subscribedAt).getTime() <= 30 * 24 * 60 * 60 * 1000
        ).length,
        suppressed: suppressedEmails.length,
      },
      topDomains: Object.entries(domainCounts)
        .sort((left, right) => right[1] - left[1])
        .slice(0, 5)
        .map(([domain, count]) => ({ domain, count })),
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdminCapability('newsletter:read');
    const body = await safeJsonParse(req);

    if (!body) {
      return errorResponse('Invalid JSON body', 400);
    }

    const ids = Array.isArray(body.ids)
      ? body.ids.filter((value): value is string => typeof value === 'string' && value.length > 0)
      : [];

    if (ids.length === 0) {
      return errorResponse('At least one subscriber id is required', 400);
    }

    const action = body.action === 'unsubscribe' ? 'unsubscribe' : null;
    if (!action) {
      return errorResponse('Unsupported newsletter action', 400);
    }

    const subscribers = await prisma.newsletter.findMany({
      where: { id: { in: ids } },
    });

    if (subscribers.length === 0) {
      return errorResponse('Subscribers not found', 404);
    }

    await prisma.newsletter.deleteMany({
      where: { id: { in: subscribers.map((subscriber) => subscriber.id) } },
    });

    await Promise.all(
      subscribers.map((subscriber) =>
        logAudit({
          userId: admin.id,
          userEmail: admin.email ?? '',
          action: 'SUPPRESS_NEWSLETTER_EMAIL',
          targetType: 'Newsletter',
          targetId: subscriber.id,
          metadata: { email: subscriber.email },
          ip: getClientIp(req),
        })
      )
    );

    return successResponse({ message: 'Subscribers removed from the newsletter list' });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
