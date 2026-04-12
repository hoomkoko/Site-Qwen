export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, AuthError } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-utils';
import { wishlistSchema, validateBody } from '@/lib/validations';

// GET /api/wishlist — get current user's wishlist
export async function GET() {
  try {
    const user = await requireAuth();

    const wishlist = await prisma.wishlist.findMany({
      where: { userId: user.id },
      include: {
        tour: {
          select: {
            id: true,
            title: true,
            slug: true,
            mainImage: true,
            price: true,
            rating: true,
            durationText: true,
            category: { select: { name: true, slug: true } },
            location: { select: { name: true, slug: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return successResponse(wishlist);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// POST /api/wishlist — toggle: add if not exists, remove if exists
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();

    const validation = validateBody(wishlistSchema, body);
    if (!validation.success) return validation.response;
    const { tourId } = validation.data;

    const tour = await prisma.tour.findUnique({ where: { id: tourId } });
    if (!tour) return errorResponse('Tour not found', 404);

    const existing = await prisma.wishlist.findUnique({
      where: { userId_tourId: { userId: user.id, tourId } },
    });

    if (existing) {
      await prisma.wishlist.delete({ where: { id: existing.id } });
      return successResponse({ added: false, message: 'Removed from wishlist' });
    }

    await prisma.wishlist.create({
      data: { userId: user.id, tourId },
    });
    return successResponse({ added: true, message: 'Added to wishlist' }, 201);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
