export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, AuthError } from '@/lib/auth';
import { errorResponse, successResponse, safeJsonParse } from '@/lib/api-utils';

// POST /api/gift-cards/redeem — redeem a gift card to the current user's account
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();

    const body = await safeJsonParse(req);
    if (!body || typeof body.code !== 'string') {
      return errorResponse('code is required', 400);
    }

    const code = (body.code as string).trim().toUpperCase();

    const giftCard = await prisma.giftCard.findUnique({ where: { code } });

    if (!giftCard) return errorResponse('Geçersiz hediye kartı kodu', 404);
    if (giftCard.status !== 'ACTIVE')
      return errorResponse('Bu hediye kartı artık aktif değil', 400);
    if (giftCard.balance <= 0) return errorResponse('Bu hediye kartının bakiyesi tükenmiş', 400);
    if (giftCard.expiresAt < new Date())
      return errorResponse('Bu hediye kartının süresi dolmuş', 400);

    // If already redeemed by someone else (not current user), reject
    if (giftCard.redeemedById && giftCard.redeemedById !== user.id) {
      return errorResponse('Bu hediye kartı zaten başka bir hesaba bağlı', 409);
    }

    // Bind to current user if not already
    if (!giftCard.redeemedById) {
      await prisma.giftCard.update({
        where: { id: giftCard.id },
        data: { redeemedById: user.id, redeemedAt: new Date() },
      });
    }

    return successResponse({
      id: giftCard.id,
      code: giftCard.code,
      balance: giftCard.balance,
      currency: giftCard.currency,
      expiresAt: giftCard.expiresAt,
    });
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
