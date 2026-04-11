export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';
import { errorResponse, successResponse, safeJsonParse } from '@/lib/api-utils';
import { resetPasswordSchema, validateBody } from '@/lib/validations';
import { log } from '@/lib/logger';

export async function POST(req: NextRequest) {
  try {
    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const validation = validateBody(resetPasswordSchema, body);
    if (!validation.success) return validation.response;

    const { token, newPassword } = validation.data;

    // Find valid, unused, non-expired token
    const resetRecord = await prisma.passwordReset.findUnique({
      where: { token },
    });

    if (!resetRecord) {
      return errorResponse('Invalid or expired reset link', 400);
    }

    if (resetRecord.usedAt) {
      return errorResponse('This reset link has already been used', 400);
    }

    if (new Date() > resetRecord.expiresAt) {
      return errorResponse('This reset link has expired. Please request a new one.', 400);
    }

    // Hash new password and update user
    const hashedPassword = await hashPassword(newPassword);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetRecord.userId },
        data: { password: hashedPassword },
      }),
      prisma.passwordReset.update({
        where: { id: resetRecord.id },
        data: { usedAt: new Date() },
      }),
    ]);

    log('info', 'PASSWORD_RESET_COMPLETED', { userId: resetRecord.userId });

    return successResponse({
      message: 'Password has been reset successfully. You can now log in.',
    });
  } catch (err: unknown) {
    log('error', 'RESET_PASSWORD_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}
