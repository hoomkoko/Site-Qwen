import { NextRequest } from 'next/server';

import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, getClientIp, logAudit, successResponse } from '@/lib/api-utils';
import { processScheduledEmails, processAbandonedCartEmails } from '@/lib/email-scheduler';
import { completeAdminJobRun, failAdminJobRun, startAdminJobRun } from '@/lib/admin-job-runs';

// POST /api/admin/process-emails - admin triggers email queue processing + abandoned cart reminders
export async function POST(req: NextRequest) {
  let jobRunId: string | null = null;

  try {
    const admin = await requireAdminCapability('settings:manage');
    const jobRun = await startAdminJobRun('process-emails', admin, '/api/admin/process-emails');
    jobRunId = jobRun.id;

    const [scheduled, abandoned] = await Promise.all([
      processScheduledEmails(),
      processAbandonedCartEmails(),
    ]);

    const recordsTouched =
      scheduled.sent + scheduled.failed + scheduled.skipped + abandoned.sent + abandoned.skipped;

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'PROCESS_EMAIL_QUEUE',
      targetType: 'EmailQueue',
      targetId: 'batch',
      metadata: { scheduled, abandoned },
      ip: getClientIp(req),
    });

    const persistedRun = await completeAdminJobRun(jobRun.id, {
      recordsTouched,
      metadata: { scheduled, abandoned },
    });

    return successResponse({
      scheduled,
      abandoned,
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

    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Email processing failed', 500);
  }
}
