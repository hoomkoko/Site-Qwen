export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { prisma } from '@/lib/prisma';
import { errorResponse, successResponse } from '@/lib/api-utils';
import { listTourAvailabilityByDate } from '@/lib/option-availability';
import { availabilityQuerySchema, validateQuery } from '@/lib/validations';

type Params = { params: Promise<{ id: string }> };

// GET /api/tours/[id]/availability?from=YYYY-MM-DD&to=YYYY-MM-DD
export async function GET(req: NextRequest, { params }: Params) {
  try {
    const { id: tourId } = await params;

    const validation = validateQuery(availabilityQuerySchema, req.nextUrl.searchParams);
    if (!validation.success) {
      return validation.response;
    }

    const { from, to } = validation.data;
    const fromDate = new Date(from);
    const toDate = new Date(to);

    if (fromDate > toDate) {
      return errorResponse("'from' must be on or before 'to'", 400);
    }

    const diffDays = (toDate.getTime() - fromDate.getTime()) / (1000 * 60 * 60 * 24);
    if (diffDays > 90) {
      return errorResponse('Date range cannot exceed 90 days', 400);
    }

    const snapshot = await listTourAvailabilityByDate(prisma, { tourId, from, to });
    if (!snapshot) {
      return errorResponse('Tour not found', 404);
    }

    return successResponse(snapshot);
  } catch (err) {
    console.error('AVAILABILITY_ERROR', err);
    return errorResponse('Internal server error', 500);
  }
}
