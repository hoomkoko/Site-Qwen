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

type AdminMessageState = {
  category: string;
  status: string;
  source: string;
  flagged: boolean;
  replied: boolean;
  assignedTo: string | null;
  repliedAt: string | null;
  tags: string[];
};

function inferCategory(subject: string, message: string) {
  const text = `${subject} ${message}`.toLowerCase();

  if (text.includes('partnership') || text.includes('collaboration')) {
    return 'partnership';
  }

  if (text.includes('complaint') || text.includes('issue') || text.includes('refund')) {
    return 'complaint';
  }

  if (text.includes('book') || text.includes('tour') || text.includes('price')) {
    return 'sales';
  }

  return 'support';
}

function defaultStateForMessage(message: {
  subject: string;
  message: string;
  isRead: boolean;
}): AdminMessageState {
  const category = inferCategory(message.subject, message.message);
  const flagged = category === 'complaint';

  return {
    category,
    status: message.isRead ? 'read' : 'unread',
    source: 'contact-form',
    flagged,
    replied: false,
    assignedTo: null,
    repliedAt: null,
    tags: [category, ...(flagged ? ['flagged'] : [])],
  };
}

function normalizeState(state: AdminMessageState) {
  const nextStatus = state.replied
    ? 'replied'
    : state.flagged
      ? 'flagged'
      : state.status === 'unread'
        ? 'unread'
        : 'read';

  return {
    ...state,
    status: nextStatus,
    tags: Array.from(
      new Set(
        [
          state.category,
          ...(state.tags ?? []),
          ...(state.flagged ? ['flagged'] : []),
          ...(state.replied ? ['replied'] : []),
        ]
          .filter(Boolean)
          .map((value) => value.toLowerCase())
      )
    ),
  };
}

export async function GET(req: NextRequest) {
  try {
    await requireAdminCapability('messages:manage');

    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
    const view = req.nextUrl.searchParams.get('view') ?? 'all';
    const category = req.nextUrl.searchParams.get('category')?.toLowerCase() ?? 'all';
    const query = req.nextUrl.searchParams.get('q')?.trim().toLowerCase() ?? '';

    const [messages, auditLogs] = await Promise.all([
      prisma.contactMessage.findMany({
        orderBy: { createdAt: 'desc' },
      }),
      prisma.auditLog.findMany({
        where: { targetType: 'ContactMessage' },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    const metadataByMessageId = new Map<string, Partial<AdminMessageState>>();

    for (const log of auditLogs) {
      const metadata = (log.metadata ?? {}) as Record<string, unknown>;
      const targetId = log.targetId;
      const current = metadataByMessageId.get(targetId) ?? {};
      const after =
        metadata.after && typeof metadata.after === 'object'
          ? (metadata.after as Partial<AdminMessageState>)
          : metadata;

      metadataByMessageId.set(targetId, {
        ...current,
        ...(after as Partial<AdminMessageState>),
      });
    }

    const normalizedMessages = messages.map((message) => {
      const defaults = defaultStateForMessage(message);
      const storedState = metadataByMessageId.get(message.id) ?? {};
      const merged = normalizeState({
        ...defaults,
        ...storedState,
      });

      return {
        ...message,
        category: merged.category,
        status: merged.status,
        source: merged.source,
        flagged: merged.flagged,
        replied: merged.replied,
        assignedTo: merged.assignedTo,
        tags: merged.tags,
      };
    });

    const filteredMessages = normalizedMessages.filter((message) => {
      if (view === 'unread' && message.status !== 'unread') {
        return false;
      }

      if (view === 'replied' && !message.replied) {
        return false;
      }

      if (view === 'flagged' && !message.flagged) {
        return false;
      }

      if (category !== 'all' && message.category !== category) {
        return false;
      }

      if (!query) {
        return true;
      }

      return [message.name, message.email, message.subject, message.message, message.category]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });

    return successResponse({
      messages: filteredMessages.slice(skip, skip + limit),
      pagination: {
        page,
        limit,
        total: filteredMessages.length,
        totalPages: Math.ceil(filteredMessages.length / limit),
      },
      counts: {
        all: normalizedMessages.length,
        unread: normalizedMessages.filter((message) => message.status === 'unread').length,
        replied: normalizedMessages.filter((message) => message.replied).length,
        flagged: normalizedMessages.filter((message) => message.flagged).length,
      },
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
    const admin = await requireAdminCapability('messages:manage');
    const body = await safeJsonParse(req);

    if (!body) {
      return errorResponse('Invalid JSON body', 400);
    }

    const ids = Array.isArray(body.ids)
      ? body.ids.filter((value): value is string => typeof value === 'string' && value.length > 0)
      : [];

    if (ids.length === 0) {
      return errorResponse('At least one message id is required', 400);
    }

    const messages = await prisma.contactMessage.findMany({
      where: { id: { in: ids } },
    });

    if (messages.length === 0) {
      return errorResponse('Messages not found', 404);
    }

    const deleteRequested = body.delete === true;
    const isRead = typeof body.isRead === 'boolean' ? body.isRead : undefined;
    const category = typeof body.category === 'string' ? body.category.toLowerCase() : undefined;
    const flagged = typeof body.flagged === 'boolean' ? body.flagged : undefined;
    const replied = typeof body.replied === 'boolean' ? body.replied : undefined;
    const assignedTo = typeof body.assignedTo === 'string' ? body.assignedTo : undefined;
    const tags = Array.isArray(body.tags)
      ? body.tags
          .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
          .map((value) => value.trim().toLowerCase())
      : undefined;

    if (deleteRequested) {
      await prisma.contactMessage.deleteMany({ where: { id: { in: ids } } });

      await Promise.all(
        messages.map((message) =>
          logAudit({
            userId: admin.id,
            userEmail: admin.email ?? '',
            action: 'DELETE_CONTACT_MESSAGE',
            targetType: 'ContactMessage',
            targetId: message.id,
            metadata: { email: message.email, subject: message.subject },
            ip: getClientIp(req),
          })
        )
      );

      return successResponse({ message: 'Messages deleted' });
    }

    if (isRead !== undefined) {
      await prisma.contactMessage.updateMany({
        where: { id: { in: ids } },
        data: { isRead },
      });
    }

    await Promise.all(
      messages.map((message) => {
        const before = normalizeState(defaultStateForMessage(message));
        const after = normalizeState({
          ...before,
          status: isRead === false ? 'unread' : before.status,
          category: category ?? before.category,
          flagged: flagged ?? before.flagged,
          replied: replied ?? before.replied,
          assignedTo: assignedTo ?? before.assignedTo,
          tags: tags ?? before.tags,
          repliedAt:
            replied === true
              ? new Date().toISOString()
              : replied === false
                ? null
                : before.repliedAt,
        });

        return logAudit({
          userId: admin.id,
          userEmail: admin.email ?? '',
          action: 'UPDATE_CONTACT_MESSAGE',
          targetType: 'ContactMessage',
          targetId: message.id,
          metadata: { before, after },
          ip: getClientIp(req),
        });
      })
    );

    return successResponse({ message: 'Messages updated' });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
