export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-utils';
import {
  getHomepagePreviewState,
  type HomepagePreviewState,
} from '@/features/admin/homepage/lib/homepage-admin-store';

export async function GET(req: NextRequest) {
  try {
    await requireAdminCapability('homepage:manage');

    const state = req.nextUrl.searchParams.get('state') === 'draft' ? 'draft' : 'live';

    return successResponse({
      state: state as HomepagePreviewState,
      homepage: await getHomepagePreviewState(state as HomepagePreviewState),
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
