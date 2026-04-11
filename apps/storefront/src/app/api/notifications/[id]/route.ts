export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, AuthError } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-utils';
import { log } from '@/lib/logger';

type Params = { params: Promise<{ id: string }> };

// PUT /api/notifications/[id] — mark a notification as read
export async function PUT(_req: NextRequest, { params }: Params) {
  try {
    const user = await requireAuth();
    const { id } = await params;

    const notification = await prisma.notification.findUnique({ where: { id } });
    if (!notification) return errorResponse('Notification not found', 404);
    if (notification.userId !== user.id) return errorResponse('Forbidden', 403);

    const updated = await prisma.notification.update({
      where: { id },
      data: { read: true, readAt: new Date() },
    });

    return successResponse(updated);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log('error', 'NOTIFICATION_READ_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}

// DELETE /api/notifications/[id] — delete a single notification
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const user = await requireAuth();
    const { id } = await params;

    const notification = await prisma.notification.findUnique({ where: { id } });
    if (!notification) return errorResponse('Notification not found', 404);
    if (notification.userId !== user.id) return errorResponse('Forbidden', 403);

    await prisma.notification.delete({ where: { id } });
    return successResponse({ deleted: true });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log('error', 'NOTIFICATION_DELETE_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}
