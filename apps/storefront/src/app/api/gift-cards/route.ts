export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, getCurrentUser, AuthError } from '@/lib/auth';
import { errorResponse, successResponse, safeJsonParse } from '@/lib/api-utils';
import { sendEmail } from '@/lib/email';
import { randomBytes } from 'crypto';

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
const ALLOWED_AMOUNTS = [25, 50, 100, 200, 500];

function generateGiftCardCode(): string {
  const part = () => randomBytes(2).toString('hex').toUpperCase();
  return `GIFT-${part()}-${part()}`;
}

// GET /api/gift-cards — list user's purchased and received gift cards
export async function GET() {
  try {
    const user = await requireAuth();

    const [purchased, received] = await Promise.all([
      prisma.giftCard.findMany({
        where: { purchasedById: user.id },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.giftCard.findMany({
        where: { redeemedById: user.id },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return successResponse({ purchased, received });
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// POST /api/gift-cards — purchase a gift card
export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(); // optional auth (guests can buy)

    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const amount = Number(body.amount);
    const recipientEmail =
      typeof body.recipientEmail === 'string' ? body.recipientEmail.trim().toLowerCase() : null;
    const recipientName =
      typeof body.recipientName === 'string' ? body.recipientName.trim().slice(0, 100) : null;
    const personalMessage =
      typeof body.personalMessage === 'string' ? body.personalMessage.trim().slice(0, 500) : null;
    const purchaserEmail =
      user?.email ??
      (typeof body.purchaserEmail === 'string' ? body.purchaserEmail.trim().toLowerCase() : null);

    if (!ALLOWED_AMOUNTS.includes(amount)) {
      return errorResponse(`Geçerli tutarlar: ${ALLOWED_AMOUNTS.join(', ')} EUR`, 400);
    }
    if (!recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
      return errorResponse('Geçerli bir alıcı e-postası giriniz', 400);
    }
    if (!purchaserEmail) {
      return errorResponse('Satın alan e-postası gerekli', 400);
    }

    // Generate unique code
    let code = '';
    for (let i = 0; i < 5; i++) {
      const candidate = generateGiftCardCode();
      const conflict = await prisma.giftCard.findUnique({
        where: { code: candidate },
        select: { id: true },
      });
      if (!conflict) {
        code = candidate;
        break;
      }
    }
    if (!code) return errorResponse('Kod oluşturulamadı, lütfen tekrar deneyin', 500);

    const expiresAt = new Date();
    expiresAt.setFullYear(expiresAt.getFullYear() + 1);

    const giftCard = await prisma.giftCard.create({
      data: {
        code,
        initialAmount: amount,
        balance: amount,
        purchasedById: user?.id ?? null,
        purchasedByEmail: purchaserEmail,
        recipientEmail,
        recipientName,
        personalMessage,
        expiresAt,
      },
    });

    // Send gift card email to recipient
    await sendEmail({
      to: recipientEmail,
      subject: `🎁 ${amount} EUR değerinde Sealand Trip hediye kartınız var!`,
      html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #1e293b; font-size: 26px; margin: 0;">🎁 Hediye Kartınız</h1>
            <p style="color: #64748b; font-size: 16px; margin-top: 8px;">Sizi özel hissettirmek istediler</p>
          </div>
          ${personalMessage ? `<div style="background: #f8fafc; border-radius: 12px; padding: 20px; border: 1px solid #e2e8f0; margin-bottom: 24px;"><p style="color: #475569; font-size: 15px; line-height: 1.6; margin: 0; font-style: italic;">"${personalMessage}"</p></div>` : ''}
          <div style="background: linear-gradient(135deg, #5945ae, #7c3aed); border-radius: 16px; padding: 32px; text-align: center; margin-bottom: 24px;">
            <p style="color: rgba(255,255,255,0.8); font-size: 14px; margin: 0 0 8px;">Hediye Kartı Kodu</p>
            <p style="color: white; font-size: 28px; font-weight: 700; letter-spacing: 4px; margin: 0 0 16px; font-family: monospace;">${code}</p>
            <p style="color: rgba(255,255,255,0.9); font-size: 22px; font-weight: 600; margin: 0;">${amount} EUR</p>
          </div>
          <div style="text-align: center; margin: 24px 0;">
            <a href="${BASE_URL}/checkout" style="background: #5945ae; color: white; padding: 14px 36px; border-radius: 12px; text-decoration: none; font-weight: 600; font-size: 16px;">
              Hemen Kullan
            </a>
          </div>
          <p style="color: #94a3b8; font-size: 13px; text-align: center;">
            Son kullanma tarihi: ${expiresAt.toLocaleDateString('tr-TR')} — <a href="${BASE_URL}/gift-cards/${code}" style="color: #5945ae;">Bakiye sorgula</a>
          </p>
        </div>
      `,
      text: `Hediye kartı kodunuz: ${code} — Tutar: ${amount} EUR — ${BASE_URL}/checkout`,
    });

    return successResponse({ id: giftCard.id, code: giftCard.code, amount }, 201);
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
