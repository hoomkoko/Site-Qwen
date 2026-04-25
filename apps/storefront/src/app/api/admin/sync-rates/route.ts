export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability } from '@/lib/auth';
import { errorResponse, successResponse, logAudit, getClientIp } from '@/lib/api-utils';
import { log } from '@/lib/logger';
import { completeAdminJobRun, failAdminJobRun, startAdminJobRun } from '@/lib/admin-job-runs';

const EXTERNAL_API_URL = 'https://open.er-api.com/v6/latest/EUR';
const SUPPORTED_CURRENCIES = ['EUR', 'USD', 'TRY', 'GBP'];

// POST /api/admin/sync-rates — admin triggers exchange rate sync
export async function POST(req: NextRequest) {
  let jobRunId: string | null = null;
  try {
    const admin = await requireAdminCapability('settings:manage');
    const jobRun = await startAdminJobRun('sync-rates', admin, '/api/admin/sync-rates');
    jobRunId = jobRun.id;

    const response = await fetch(EXTERNAL_API_URL);
    if (!response.ok) {
      return errorResponse('Failed to fetch rates from external API', 502);
    }

    const data = await response.json();
    if (!data?.rates) {
      return errorResponse('Invalid response from exchange rate API', 502);
    }

    const rates: Record<string, number> = {};
    for (const currency of SUPPORTED_CURRENCIES) {
      rates[currency] = data.rates[currency] ?? 1;
    }
    rates.EUR = 1;

    await prisma.exchangeRate.upsert({
      where: { id: 'current' },
      update: { rates, base: 'EUR' },
      create: { id: 'current', rates, base: 'EUR' },
    });

    const recordsTouched = Object.keys(rates).length;

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'SYNC_EXCHANGE_RATES',
      targetType: 'ExchangeRate',
      targetId: 'current',
      metadata: rates,
      ip: getClientIp(req),
    });
    log('info', 'ADMIN_ACTION', {
      userId: admin.id,
      ip: getClientIp(req),
      details: { action: 'SYNC_EXCHANGE_RATES' },
    });

    const persistedRun = await completeAdminJobRun(jobRun.id, {
      recordsTouched,
      metadata: { rates },
    });

    return successResponse({
      rates,
      message: 'Exchange rates synced successfully',
      jobRun: {
        id: persistedRun.id,
        status: persistedRun.status,
        recordsTouched: persistedRun.recordsTouched,
        startedAt: persistedRun.startedAt.toISOString(),
        completedAt: persistedRun.completedAt?.toISOString() ?? null,
      },
    });
  } catch (err: unknown) {
    if (jobRunId) {
      await failAdminJobRun(jobRunId, err);
    }
    if (err && typeof err === 'object' && 'status' in err) {
      const authErr = err as { message: string; status: number };
      return errorResponse(authErr.message, authErr.status);
    }
    return errorResponse('Internal server error', 500);
  }
}
