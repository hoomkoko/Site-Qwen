export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { errorResponse, successResponse } from '@/lib/api-utils';
import { log } from '@/lib/logger';

type Params = { params: Promise<{ tourId: string }> };

// GET /api/images/tour/[tourId] — public tour media list
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { tourId } = await params;

    const media = await prisma.media.findMany({
      where: { tourId },
      orderBy: [{ isFeatured: 'desc' }, { orderIndex: 'asc' }],
    });

    return successResponse({ media });
  } catch (err: unknown) {
    log('error', 'IMAGES_TOUR_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}
