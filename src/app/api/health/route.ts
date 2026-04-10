export const dynamic = 'force-dynamic';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';
import { logApiTrace, startRequestTrace, withTraceHeaders } from '@/lib/api-utils';
import { constants } from 'fs';
import { access } from 'fs/promises';
import { join } from 'path';

const startTime = Date.now();
const uploadDirectory = join(process.cwd(), 'public', 'uploads');

export async function GET(req: NextRequest) {
  const trace = startRequestTrace(req, '/api/health');
  const uptime = Math.floor((Date.now() - startTime) / 1000);
  const dbStartedAt = Date.now();

  try {
    const [storageResult] = await Promise.all([
      access(uploadDirectory, constants.R_OK | constants.W_OK)
        .then(() => 'writable')
        .catch(() => 'unavailable'),
      prisma.$queryRaw`SELECT 1`,
    ]);
    const dbLatencyMs = Date.now() - dbStartedAt;

    const response = NextResponse.json(
      {
        status: storageResult === 'writable' ? 'ok' : 'degraded',
        uptime,
        database: 'connected',
        storage: storageResult,
        uploadDirectory,
        dbLatencyMs,
        timestamp: new Date().toISOString(),
      },
      { status: storageResult === 'writable' ? 200 : 503 }
    );
    logApiTrace(trace, {
      event: 'API_HEALTH_CHECK',
      statusCode: storageResult === 'writable' ? 200 : 503,
      details: { uptime, dbLatencyMs, storage: storageResult },
    });
    return withTraceHeaders(response, trace);
  } catch {
    const response = NextResponse.json(
      {
        status: 'degraded',
        uptime,
        database: 'disconnected',
        storage: 'unknown',
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
    logApiTrace(trace, {
      event: 'API_HEALTH_CHECK',
      statusCode: 503,
      level: 'error',
      details: { uptime },
    });
    return withTraceHeaders(response, trace);
  }
}
