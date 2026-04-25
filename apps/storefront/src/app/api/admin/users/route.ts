export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { randomBytes } from 'crypto';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError, hashPassword } from '@/lib/auth';
import {
  errorResponse,
  isDatabaseUnavailableError,
  successResponse,
  parsePagination,
  logAudit,
  getClientIp,
  safeJsonParse,
} from '@/lib/api-utils';
import { adminRoleValues, hasAdminCapability } from '@sealand/auth';
import { log } from '@/lib/logger';
import { sanitizeUserUploadAvatar } from '@/lib/non-gallery-upload-assets';
import { sendPasswordResetEmail } from '@/lib/email';

function generateTemporaryStaffPassword() {
  return `SL-${randomBytes(18).toString('base64url')}`;
}

function generateStaffInviteToken() {
  return randomBytes(32).toString('hex');
}

// GET /api/admin/users — admin only
export async function GET(req: NextRequest) {
  const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
  const id = req.nextUrl.searchParams.get('id');
  const role = req.nextUrl.searchParams.get('role');
  const accountType = req.nextUrl.searchParams.get('accountType');
  const engagement = req.nextUrl.searchParams.get('engagement');
  const joinedAfter = req.nextUrl.searchParams.get('joinedAfter');
  const q = req.nextUrl.searchParams.get('q');

  try {
    await requireAdminCapability('users:manage');

    const where: Record<string, unknown> = {};

    if (id) {
      where.id = id;
    }

    if (role && role !== 'all') {
      where.role = role;
    }

    if (accountType === 'guest') {
      where.isGuest = true;
    } else if (accountType === 'registered') {
      where.isGuest = false;
    }

    if (engagement === 'with-bookings') {
      where.bookings = { some: {} };
    } else if (engagement === 'with-reviews') {
      where.reviews = { some: {} };
    } else if (engagement === 'active-customers') {
      where.OR = [{ bookings: { some: {} } }, { reviews: { some: {} } }];
    }

    if (joinedAfter) {
      const date = new Date(joinedAfter);
      if (!isNaN(date.getTime())) {
        where.createdAt = { gte: date };
      }
    }

    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          phone: true,
          image: true,
          isGuest: true,
          referralCode: true,
          createdAt: true,
          userLoyalty: {
            select: {
              totalPoints: true,
              currentTier: true,
              bookingCount: true,
              totalSpent: true,
            },
          },
          _count: {
            select: {
              bookings: true,
              reviews: true,
              notifications: true,
              referrals: true,
              purchasedGiftCards: true,
              redeemedGiftCards: true,
            },
          },
        },
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.user.count({ where }),
    ]);

    return successResponse({
      users: await Promise.all(users.map((user) => sanitizeUserUploadAvatar(user))),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    if (isDatabaseUnavailableError(err)) {
      return successResponse({
        degraded: true,
        degradedReason: 'database_unavailable',
        degradedMessage:
          'The database could not be reached, so live user records are temporarily unavailable.',
        users: [],
        pagination: { page, limit, total: 0, totalPages: 0 },
      });
    }
    return errorResponse('Internal server error', 500);
  }
}

// POST /api/admin/users — create a staff user
export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminCapability('users:manage');
    if (!hasAdminCapability(admin.role, 'roles:manage')) {
      throw new AuthError('Forbidden', 403);
    }

    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const name =
      typeof body.name === 'string' && body.name.trim().length > 0 ? body.name.trim() : null;
    const email =
      typeof body.email === 'string' && body.email.trim().length > 0
        ? body.email.trim().toLowerCase()
        : null;
    const role =
      typeof body.role === 'string' && (adminRoleValues as readonly string[]).includes(body.role)
        ? body.role
        : null;

    if (!email) return errorResponse('Email is required.', 400);
    if (!role || role === 'CUSTOMER') return errorResponse('A valid admin role is required.', 400);

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return errorResponse('A user with this email already exists.', 409);

    const tempPassword = generateTemporaryStaffPassword();
    const hashedPassword = await hashPassword(tempPassword);
    const inviteToken = generateStaffInviteToken();
    const inviteExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name,
          email,
          role: role as Parameters<typeof prisma.user.create>[0]['data']['role'],
          password: hashedPassword,
        },
        select: { id: true, name: true, email: true, role: true, createdAt: true },
      });

      await tx.passwordReset.create({
        data: {
          userId: user.id,
          token: inviteToken,
          expiresAt: inviteExpiresAt,
        },
      });

      return user;
    });

    sendPasswordResetEmail(email, inviteToken);

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'CREATE_STAFF_USER',
      targetType: 'User',
      targetId: created.id,
      metadata: { role, name, email },
      ip: getClientIp(req),
    });
    log('info', 'ADMIN_ACTION', {
      userId: admin.id,
      ip: getClientIp(req),
      details: { action: 'CREATE_STAFF_USER', targetId: created.id, role },
    });

    return successResponse(
      {
        ...created,
        createdAt: created.createdAt.toISOString(),
        inviteDelivery: 'queued',
        inviteExpiresAt: inviteExpiresAt.toISOString(),
      },
      201
    );
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
