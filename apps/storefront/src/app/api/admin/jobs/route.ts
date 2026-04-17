export const dynamic = 'force-dynamic';

import { AuthError, requireAdminCapability } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-utils';
import { listAdminJobRuns } from '@/lib/admin-job-runs';
import { adminJobCatalog } from '@/features/admin/jobs/lib/admin-job-catalog';

export async function GET() {
  try {
    await requireAdminCapability('jobs:view');

    const runs = await listAdminJobRuns(30);
    const latestByJobKey = Object.fromEntries(
      adminJobCatalog.map((job) => [job.key, runs.find((run) => run.jobKey === job.key) ?? null])
    );

    const counts = {
      total: runs.length,
      running: runs.filter((run) => run.status === 'RUNNING').length,
      failed: runs.filter((run) => run.status === 'FAILED').length,
      completed: runs.filter((run) => run.status === 'COMPLETED').length,
    };

    return successResponse({
      runs,
      latestByJobKey,
      counts,
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
