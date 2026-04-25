export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  successResponse,
  logAudit,
  getClientIp,
  safeJsonParse,
} from '@/lib/api-utils';
import { adminUpdateUserSchema, validateBody } from '@/lib/validations';
import { log } from '@/lib/logger';
import { hasAdminAccess } from '@sealand/auth';

// PUT /api/admin/users/[id] — admin update user role
export async function PUT(req: NextRequest, context: { params: Promise<unknown> }) {
  try {
    const admin = await requireAdminCapability('roles:manage');
    const { id } = (await context.params) as { id: string };
    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const validation = validateBody(adminUpdateUserSchema, body);
    if (!validation.success) return validation.response;

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) return errorResponse('User not found', 404);

    const data: Record<string, unknown> = {};
    if (validation.data.role !== undefined) {
      if (admin.id === id && !hasAdminAccess(validation.data.role)) {
        return errorResponse('You cannot remove your own admin access.', 400);
      }
      data.role = validation.data.role;
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, name: true, email: true, role: true },
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'UPDATE_USER_ROLE',
      targetType: 'User',
      targetId: id,
      metadata: { oldRole: user.role, newRole: validation.data.role },
      ip: getClientIp(req),
    });
    log('info', 'ADMIN_ACTION', {
      userId: admin.id,
      ip: getClientIp(req),
      details: {
        action: 'UPDATE_USER_ROLE',
        targetId: id,
        oldRole: user.role,
        newRole: validation.data.role,
      },
    });

    return successResponse(updated);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

export async function PATCH(req: NextRequest, context: { params: Promise<unknown> }) {
  return PUT(req, context);
}
