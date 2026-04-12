export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { errorResponse, successResponse, safeJsonParse } from '@/lib/api-utils';
import { trackConversion } from '@/lib/feature-flags';

// POST /api/experiments/[key]/convert
// Body: { visitorId: string }
export async function POST(req: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const body = await safeJsonParse(req);

  const visitorId = body?.visitorId as string | undefined;
  if (
    !visitorId ||
    typeof visitorId !== 'string' ||
    visitorId.length < 1 ||
    visitorId.length > 200
  ) {
    return errorResponse('visitorId is required', 400);
  }

  const converted = await trackConversion(key, visitorId);

  return successResponse({ converted, flagKey: key, visitorId });
}
