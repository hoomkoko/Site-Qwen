export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, AuthError } from '@/lib/auth';
import { errorResponse, successResponse, safeJsonParse } from '@/lib/api-utils';
import { updateProfileSchema, validateBody } from '@/lib/validations';
import {
  sanitizeLocalUploadAssetUrl,
  sanitizeUserUploadAvatar,
} from '@/lib/non-gallery-upload-assets';

// GET /api/profile — get current user profile
export async function GET() {
  try {
    const user = await requireAuth();

    const [bookingCount, reviewCount, wishlistCount] = await Promise.all([
      prisma.booking.count({ where: { userId: user.id } }),
      prisma.review.count({ where: { userId: user.id } }),
      prisma.wishlist.count({ where: { userId: user.id } }),
    ]);

    return successResponse({
      ...(await sanitizeUserUploadAvatar(user)),
      stats: { bookingCount, reviewCount, wishlistCount },
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// PUT /api/profile — update own profile
export async function PUT(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const validation = validateBody(updateProfileSchema, body);
    if (!validation.success) return validation.response;
    const data = validation.data;

    // Check email uniqueness if changing
    if (data.email && data.email !== user.email) {
      const existing = await prisma.user.findUnique({ where: { email: data.email } });
      if (existing) return errorResponse('Email already in use', 409);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        name: data.name ?? user.name,
        email: data.email ?? user.email,
        phone: data.phone !== undefined ? data.phone : user.phone,
        address: data.address !== undefined ? data.address : user.address,
        image:
          data.image !== undefined
            ? await sanitizeLocalUploadAssetUrl(data.image)
            : await sanitizeLocalUploadAssetUrl(user.image),
      },
      omit: { password: true },
    });

    return successResponse(await sanitizeUserUploadAvatar(updated));
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
