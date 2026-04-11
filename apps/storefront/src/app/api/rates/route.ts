export const dynamic = 'force-dynamic';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse } from '@/lib/api-utils';
import { log } from '@/lib/logger';

const FALLBACK_RATES: Record<string, number> = {
  EUR: 1,
  USD: 1.09,
  TRY: 34.2,
  GBP: 0.84,
};

// GET /api/rates — public, returns cached exchange rates
export async function GET() {
  try {
    const record = await prisma.exchangeRate.findUnique({ where: { id: 'current' } });

    if (record) {
      return successResponse({
        base: record.base,
        rates: record.rates,
        updatedAt: record.updatedAt,
      });
    }

    return successResponse({
      base: 'EUR',
      rates: FALLBACK_RATES,
      updatedAt: null,
    });
  } catch (err: unknown) {
    log('error', 'RATES_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}
