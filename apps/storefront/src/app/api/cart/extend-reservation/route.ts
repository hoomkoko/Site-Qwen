export const dynamic = 'force-dynamic';
import { requireAuth, AuthError } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse } from '@/lib/api-utils';

// POST /api/cart/extend-reservation
// Extends all active cart reservations by 30 minutes.
// Call this while the user is on the checkout page (every ~20 min).
export async function POST() {
  try {
    const user = await requireAuth();

    const cartItems = await prisma.cartItem.findMany({
      where: { userId: user.id },
      select: { id: true },
    });
    const cartItemIds = cartItems.map((i) => i.id);

    if (cartItemIds.length === 0) return successResponse({ extended: 0 });

    const result = await prisma.cartReservation.updateMany({
      where: {
        cartItemId: { in: cartItemIds },
        expiresAt: { gt: new Date() }, // only extend non-expired ones
      },
      data: { expiresAt: new Date(Date.now() + 30 * 60 * 1000) },
    });

    // Opportunistically clean up globally expired reservations
    await prisma.cartReservation.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });

    return successResponse({ extended: result.count });
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
