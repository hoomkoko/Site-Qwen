export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, successResponse, safeJsonParse } from '@/lib/api-utils';
import { promoValidateSchema, validateBody } from '@/lib/validations';
import { log } from '@/lib/logger';
import { calculateCheckoutQuote, calculatePromoDiscount } from '@/lib/pricing';

// POST /api/promo/validate — validate and apply a promo code
export async function POST(req: NextRequest) {
  try {
    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const validation = validateBody(promoValidateSchema, body);
    if (!validation.success) return validation.response;

    const code = validation.data.code.trim().toUpperCase();
    const subtotal = validation.data.subtotal;

    const promo = await prisma.promoCode.findUnique({ where: { code } });
    if (!promo || !promo.isActive) return errorResponse('Invalid promo code', 404);

    const now = new Date();
    if (promo.validFrom && now < promo.validFrom)
      return errorResponse('Promo code is not yet active', 400);
    if (promo.validUntil && now > promo.validUntil)
      return errorResponse('Promo code has expired', 400);
    if (promo.maxUses && promo.usedCount >= promo.maxUses)
      return errorResponse('Promo code usage limit reached', 400);

    const discount = calculatePromoDiscount(subtotal, {
      discountType: promo.discountType,
      discountValue: promo.discountValue,
    });
    const quote = calculateCheckoutQuote(subtotal, {
      discountType: promo.discountType,
      discountValue: promo.discountValue,
    });

    return successResponse({
      code: promo.code,
      discountType: promo.discountType,
      discountValue: promo.discountValue,
      discount,
      quote,
      newTotal: quote.total,
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log('error', 'PROMO_VALIDATE_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}

// GET /api/promo — admin: list all promo codes
export async function GET() {
  try {
    await requireAdminCapability('settings:manage');
    const promos = await prisma.promoCode.findMany({ orderBy: { createdAt: 'desc' } });
    return successResponse(promos);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log('error', 'PROMO_LIST_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}
