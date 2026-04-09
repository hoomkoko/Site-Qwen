import { prisma } from '@/lib/prisma';
import type { SafeUser } from '@/lib/auth';
import {
  getAdminJobDefinition,
  type AdminJobKey,
} from '@/features/admin/jobs/lib/admin-job-catalog';

type CompleteJobRunInput = {
  recordsTouched?: number | null;
  metadata?: unknown;
};

type AdminJobRunRecord = {
  id: string;
  jobKey: string;
  jobLabel: string;
  status: string;
  sourceEndpoint: string | null;
  startedById: string | null;
  startedByEmail: string | null;
  startedAt: Date;
  completedAt: Date | null;
  recordsTouched: number | null;
  failureReason: string | null;
  metadata: unknown;
  createdAt: Date;
  updatedAt: Date;
};

export async function startAdminJobRun(
  jobKey: AdminJobKey,
  admin: SafeUser,
  sourceEndpoint?: string
) {
  const definition = getAdminJobDefinition(jobKey);
  if (!definition) {
    throw new Error(`Unknown admin job: ${jobKey}`);
  }

  return prisma.adminJobRun.create({
    data: {
      jobKey,
      jobLabel: definition.label,
      status: 'RUNNING',
      sourceEndpoint: sourceEndpoint ?? definition.endpoint,
      startedById: admin.id,
      startedByEmail: admin.email ?? null,
    },
  });
}

export async function completeAdminJobRun(runId: string, input: CompleteJobRunInput = {}) {
  return prisma.adminJobRun.update({
    where: { id: runId },
    data: {
      status: 'COMPLETED',
      completedAt: new Date(),
      recordsTouched: input.recordsTouched ?? null,
      metadata: input.metadata === undefined ? undefined : (input.metadata as object),
      failureReason: null,
    },
  });
}

export async function failAdminJobRun(runId: string, error: unknown, metadata?: unknown) {
  return prisma.adminJobRun.update({
    where: { id: runId },
    data: {
      status: 'FAILED',
      completedAt: new Date(),
      failureReason: error instanceof Error ? error.message : String(error),
      metadata: metadata === undefined ? undefined : (metadata as object),
    },
  });
}

export function serializeAdminJobRun(run: AdminJobRunRecord) {
  return {
    id: run.id,
    jobKey: run.jobKey,
    jobLabel: run.jobLabel,
    status: run.status,
    sourceEndpoint: run.sourceEndpoint,
    startedById: run.startedById,
    startedByEmail: run.startedByEmail,
    startedAt: run.startedAt.toISOString(),
    completedAt: run.completedAt?.toISOString() ?? null,
    recordsTouched: run.recordsTouched ?? null,
    failureReason: run.failureReason ?? null,
    metadata: run.metadata ?? null,
    createdAt: run.createdAt.toISOString(),
    updatedAt: run.updatedAt.toISOString(),
  };
}

export async function listAdminJobRuns(limit = 20) {
  const runs = await prisma.adminJobRun.findMany({
    orderBy: [{ startedAt: 'desc' }, { createdAt: 'desc' }],
    take: limit,
  });

  return runs.map((run) => serializeAdminJobRun(run));
}
