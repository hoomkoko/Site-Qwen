export const dynamic = 'force-dynamic';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';
import { logApiTrace, startRequestTrace, withTraceHeaders } from '@/lib/api-utils';
import { getUploadDirectoryHealth } from '@/lib/upload-storage';

const startTime = Date.now();

export async function GET(req: NextRequest) {
  const trace = startRequestTrace(req, '/api/health');
  const uptime = Math.floor((Date.now() - startTime) / 1000);
  const dbStartedAt = Date.now();

  try {
    const [storageResult] = await Promise.all([
      getUploadDirectoryHealth(),
      prisma.$queryRaw`SELECT 1`,
    ]);
    const dbLatencyMs = Date.now() - dbStartedAt;

    const response = NextResponse.json(
      {
        status: storageResult.storage === 'writable' ? 'ok' : 'degraded',
        uptime,
        database: 'connected',
        storage: storageResult.storage,
        uploadDirectory: storageResult.writableDirectory,
        uploadDirectories: storageResult.directories,
        dbLatencyMs,
        timestamp: new Date().toISOString(),
      },
      { status: storageResult.storage === 'writable' ? 200 : 503 }
    );
    logApiTrace(trace, {
      event: 'API_HEALTH_CHECK',
      statusCode: storageResult.storage === 'writable' ? 200 : 503,
      details: { uptime, dbLatencyMs, storage: storageResult.storage },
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
