export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, AuthError } from '@/lib/auth';
import { errorResponse, successResponse, logAudit, getClientIp } from '@/lib/api-utils';
import { log } from '@/lib/logger';

type Params = { params: Promise<{ id: string }> };

// PUT /api/contact/[id] — admin: mark as read
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;
    const body = await req.json();

    const existing = await prisma.contactMessage.findUnique({ where: { id } });
    if (!existing) return errorResponse('Message not found', 404);

    const updated = await prisma.contactMessage.update({
      where: { id },
      data: { isRead: body.isRead ?? true },
    });

    log('info', 'ADMIN_ACTION', {
      userId: admin.id,
      ip: getClientIp(req),
      details: { action: 'UPDATE_CONTACT_MESSAGE', targetId: id },
    });

    return successResponse(updated);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// DELETE /api/contact/[id] — admin
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;

    const existing = await prisma.contactMessage.findUnique({ where: { id } });
    if (!existing) return errorResponse('Message not found', 404);

    await prisma.contactMessage.delete({ where: { id } });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'DELETE_CONTACT_MESSAGE',
      targetType: 'ContactMessage',
      targetId: id,
      ip: getClientIp(req),
    });
    log('info', 'ADMIN_ACTION', {
      userId: admin.id,
      ip: getClientIp(req),
      details: { action: 'DELETE_CONTACT_MESSAGE', targetId: id },
    });

    return successResponse({ message: 'Message deleted' });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
