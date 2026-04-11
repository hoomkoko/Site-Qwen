export const dynamic = 'force-dynamic';
import { requireAuth, verifyPassword, hashPassword } from '@/lib/auth';
import { AuthError } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { errorResponse, successResponse, safeJsonParse, getClientIp } from '@/lib/api-utils';
import { changePasswordSchema, validateBody } from '@/lib/validations';
import { NextRequest } from 'next/server';
import { log } from '@/lib/logger';

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();

    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const validation = validateBody(changePasswordSchema, body);
    if (!validation.success) return validation.response;

    const { currentPassword, newPassword } = validation.data;

    // Fetch user with password hash
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { password: true },
    });

    if (!dbUser?.password) {
      return errorResponse('Cannot change password for this account', 400);
    }

    // Verify current password
    const isValid = await verifyPassword(currentPassword, dbUser.password);
    if (!isValid) {
      log('warn', 'AUTH_ERROR', {
        userId: user.id,
        ip: getClientIp(req),
        details: { reason: 'wrong_current_password' },
      });
      return errorResponse('Current password is incorrect', 401);
    }

    // Hash and update new password
    const newHash = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: { password: newHash },
    });

    log('info', 'PASSWORD_CHANGED', { userId: user.id, ip: getClientIp(req) });

    return successResponse({ message: 'Password changed successfully' });
  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }
    return errorResponse('Internal server error', 500);
  }
}
