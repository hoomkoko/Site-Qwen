export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyPassword, createToken, setSessionCookie } from '@/lib/auth';
import { errorResponse, successResponse, getClientIp } from '@/lib/api-utils';
import { loginSchema, validateBody } from '@/lib/validations';
import { log } from '@/lib/logger';
import { checkBruteForce, recordFailedAttempt, clearFailedAttempts } from '@/lib/redis';
import bcrypt from 'bcryptjs';
import { sanitizeUserUploadAvatar } from '@/lib/non-gallery-upload-assets';

// Timing-safe: kullanıcı bulunamadığında da bcrypt çalıştırarak zaman farkını ortadan kaldırır
const DUMMY_HASH = '$2b$12$LJ3m4ys3Lg7l/OpGj20qYeOQmYkv1Xa9CHkY2JpC4AEG0LRmsNqWy';

export async function POST(req: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return errorResponse('Invalid JSON body', 400);
    }

    const validation = validateBody(loginSchema, body);
    if (!validation.success) return validation.response;

    const { email, password } = validation.data;
    const ip = getClientIp(req);
    const bruteKey = `${ip}:${email}`;

    // Brute force check (merkezi in-memory modül)
    const { locked, remainingMs } = await checkBruteForce(bruteKey);
    if (locked) {
      const mins = Math.ceil(remainingMs / 60000);
      log('warn', 'LOGIN_LOCKED', { ip, details: { email, remainingMs } });
      return errorResponse(`Account temporarily locked. Try again in ${mins} minute(s).`, 429);
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.password) {
      // Timing-safe: dummy bcrypt karşılaştırması ile zamanlama farkını engelle
      await bcrypt.compare(password, DUMMY_HASH);
      await recordFailedAttempt(bruteKey);
      log('warn', 'USER_LOGIN_FAILED', { ip, details: { email, reason: 'invalid_credentials' } });
      return errorResponse('Invalid email or password', 401);
    }

    const valid = await verifyPassword(password, user.password);
    if (!valid) {
      await recordFailedAttempt(bruteKey);
      log('warn', 'USER_LOGIN_FAILED', {
        userId: user.id,
        ip,
        details: { email, reason: 'wrong_password' },
      });
      return errorResponse('Invalid email or password', 401);
    }

    await clearFailedAttempts(bruteKey);

    const token = await createToken(user);
    await setSessionCookie(token);

    log('info', 'USER_LOGIN', { userId: user.id, ip });

    const { password: _, ...safeUser } = user;
    const sanitizedUser = await sanitizeUserUploadAvatar(safeUser);
    return successResponse({ user: sanitizedUser, token });
  } catch (err: unknown) {
    log('error', 'LOGIN_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}
