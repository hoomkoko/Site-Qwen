export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';

import { executeScheduledCatalogReleases } from '@/features/admin/catalog/lib/catalog-release-engine';
import { revalidateTourPublicSurfaces } from '@/lib/catalog-cache';
import { log } from '@/lib/logger';

const CRON_SECRET = process.env.CRON_SECRET;

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (!CRON_SECRET || authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const result = await executeScheduledCatalogReleases({ limit: 50 });
    await Promise.all(
      result.results
        .filter((entry) => entry.status === 'published')
        .map((entry) => revalidateTourPublicSurfaces(entry.tourId))
    );
    log('info', 'CRON_CATALOG_RELEASES_COMPLETE', { details: result });
    return NextResponse.json(result);
  } catch (err) {
    log('error', 'CRON_CATALOG_RELEASES_ERROR', { details: { error: String(err) } });
    return NextResponse.json({ error: 'Catalog release processing failed' }, { status: 500 });
  }
}
