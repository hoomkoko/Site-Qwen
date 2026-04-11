export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, AuthError } from '@/lib/auth';
import { errorResponse, successResponse, safeJsonParse } from '@/lib/api-utils';
import { sendEmail } from '@/lib/email';

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

// POST /api/referral/invite — send invitation email to a friend
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();

    const body = await safeJsonParse(req);
    if (!body || typeof body.email !== 'string') {
      return errorResponse('email is required', 400);
    }

    const friendEmail = (body.email as string).trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(friendEmail)) {
      return errorResponse('Geçerli bir e-posta giriniz', 400);
    }

    // Cannot invite yourself
    if (friendEmail === user.email?.toLowerCase()) {
      return errorResponse('Kendinizi davet edemezsiniz', 400);
    }

    // Check if already registered
    const existing = await prisma.user.findUnique({
      where: { email: friendEmail },
      select: { id: true },
    });
    if (existing) return errorResponse('Bu e-posta adresi zaten kayıtlı', 409);

    if (!user.referralCode) return errorResponse('Referral kodunuz bulunamadı', 400);

    const registerUrl = `${BASE_URL}/register?ref=${encodeURIComponent(user.referralCode)}`;

    await sendEmail({
      to: friendEmail,
      subject: `${user.name ?? 'Biri'} sizi Sealand Trip'e davet ediyor! 🎉`,
      html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
          <h1 style="color: #1e293b; font-size: 24px; margin: 0 0 12px;">Özel davetiyeniz var!</h1>
          <p style="color: #475569; font-size: 16px; line-height: 1.6;">
            <strong>${user.name ?? 'Bir arkadaşınız'}</strong>, sizi Sealand Trip'e davet ediyor.
            Kayıt olurken <strong>${user.referralCode}</strong> kodunu kullanın ve ilk turunuzda indirim kazanın!
          </p>
          <div style="text-align: center; margin: 32px 0;">
            <a href="${registerUrl}" style="background: #5945ae; color: white; padding: 14px 36px; border-radius: 12px; text-decoration: none; font-weight: 600; font-size: 16px;">
              Kayıt Ol &amp; İndirim Kazan
            </a>
          </div>
          <p style="color: #94a3b8; font-size: 13px; text-align: center;">
            Sealand Trip — Unutulmaz deneyimler için <a href="${BASE_URL}" style="color: #5945ae;">sealandtrip.com</a>
          </p>
        </div>
      `,
      text: `${user.name ?? 'Bir arkadaşınız'} sizi Sealand Trip'e davet ediyor! Kayıt olmak için: ${registerUrl}`,
    });

    return successResponse({ sent: true });
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
