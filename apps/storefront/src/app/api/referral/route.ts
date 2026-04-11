export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, AuthError } from '@/lib/auth';
import { errorResponse, successResponse, safeJsonParse } from '@/lib/api-utils';

// GET /api/referral — get current user's referral code and stats
export async function GET() {
  try {
    const user = await requireAuth();

    const referrals = await prisma.referral.findMany({
      where: { referrerId: user.id },
      select: { id: true, status: true, rewardAmount: true, createdAt: true, completedAt: true },
    });

    const completed = referrals.filter((r) => r.status === 'COMPLETED');
    const earned = completed.reduce((sum, r) => sum + r.rewardAmount * 2, 0); // both sides

    return successResponse({
      code: user.referralCode,
      stats: {
        invited: referrals.length,
        completed: completed.length,
        earned,
      },
      history: referrals,
    });
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// POST /api/referral — apply a referral code to current user's account
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();

    const body = await safeJsonParse(req);
    if (!body || typeof body.code !== 'string') {
      return errorResponse('code is required', 400);
    }

    const code = (body.code as string).trim().toUpperCase();

    // Find referrer
    const referrer = await prisma.user.findUnique({
      where: { referralCode: code },
      select: { id: true },
    });

    if (!referrer) return errorResponse('Geçersiz referral kodu', 404);
    if (referrer.id === user.id) return errorResponse('Kendi kodunuzu kullanamazsınız', 400);

    // Check if user was already referred
    const existing = await prisma.referral.findUnique({
      where: { referredId: user.id },
    });
    if (existing) return errorResponse('Bu hesaba zaten bir referral kodu uygulandı', 409);

    const referral = await prisma.referral.create({
      data: {
        referrerId: referrer.id,
        referredId: user.id,
        code,
        status: 'PENDING',
      },
    });

    return successResponse({ referral }, 201);
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
