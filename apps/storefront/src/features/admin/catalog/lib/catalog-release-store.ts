import { Prisma } from '@/generated/prisma';
import type { PrismaClient } from '@/generated/prisma';
import { prisma } from '@/lib/prisma';

type PrismaScope = PrismaClient | Prisma.TransactionClient;

export type CatalogReleaseStatus =
  | 'draft'
  | 'in_review'
  | 'approved'
  | 'scheduled'
  | 'published'
  | 'failed'
  | 'cancelled';

export type CatalogReleaseDecision =
  | 'submitted'
  | 'approved'
  | 'scheduled'
  | 'published'
  | 'rejected'
  | 'cancelled'
  | 'failed';

export type CatalogReleaseActor = {
  id?: string | null;
  email?: string | null;
};

type CatalogReleaseModel = {
  id: string;
  entityType: string;
  entityId: string;
  sourceVersionId: string | null;
  status: string;
  changeNote: string | null;
  scheduledFor: Date | null;
  requestedById: string | null;
  requestedByEmail: string | null;
  approvedById: string | null;
  approvedByEmail: string | null;
  publishedById: string | null;
  publishedByEmail: string | null;
  publishedAt: Date | null;
  lastError: string | null;
  metadata: unknown;
  createdAt: Date;
  updatedAt: Date;
  approvals?: CatalogReleaseApprovalModel[];
};

type CatalogReleaseApprovalModel = {
  id: string;
  releaseId: string;
  decision: string;
  note: string | null;
  actorId: string | null;
  actorEmail: string | null;
  metadata: unknown;
  createdAt: Date;
};

function asJsonValue(value: unknown) {
  if (value === undefined) {
    return undefined;
  }

  if (value === null) {
    return Prisma.DbNull;
  }

  return value as Prisma.InputJsonValue;
}

export function serializeCatalogReleaseApproval(approval: CatalogReleaseApprovalModel) {
  return {
    id: approval.id,
    releaseId: approval.releaseId,
    decision: approval.decision,
    note: approval.note,
    actorId: approval.actorId,
    actorEmail: approval.actorEmail,
    metadata: approval.metadata && typeof approval.metadata === 'object' ? approval.metadata : null,
    createdAt: approval.createdAt.toISOString(),
  };
}

export function serializeCatalogRelease(release: CatalogReleaseModel) {
  return {
    id: release.id,
    entityType: release.entityType,
    entityId: release.entityId,
    sourceVersionId: release.sourceVersionId,
    status: release.status,
    changeNote: release.changeNote,
    scheduledFor: release.scheduledFor?.toISOString() ?? null,
    requestedById: release.requestedById,
    requestedByEmail: release.requestedByEmail,
    approvedById: release.approvedById,
    approvedByEmail: release.approvedByEmail,
    publishedById: release.publishedById,
    publishedByEmail: release.publishedByEmail,
    publishedAt: release.publishedAt?.toISOString() ?? null,
    lastError: release.lastError,
    metadata: release.metadata && typeof release.metadata === 'object' ? release.metadata : null,
    approvals: release.approvals?.map(serializeCatalogReleaseApproval) ?? [],
    createdAt: release.createdAt.toISOString(),
    updatedAt: release.updatedAt.toISOString(),
  };
}

export async function recordCatalogReleaseApproval(params: {
  tx: PrismaScope;
  releaseId: string;
  decision: CatalogReleaseDecision;
  note?: string | null;
  actor?: CatalogReleaseActor;
  metadata?: unknown;
}) {
  const approval = await params.tx.catalogReleaseApproval.create({
    data: {
      releaseId: params.releaseId,
      decision: params.decision,
      note: params.note ?? null,
      actorId: params.actor?.id ?? null,
      actorEmail: params.actor?.email ?? null,
      metadata: asJsonValue(params.metadata),
    },
  });

  return serializeCatalogReleaseApproval(approval);
}

export async function upsertCatalogReleaseBySourceVersion(params: {
  tx: PrismaScope;
  entityType: string;
  entityId: string;
  sourceVersionId: string;
  status: CatalogReleaseStatus;
  changeNote?: string | null;
  scheduledFor?: Date | null;
  actor?: CatalogReleaseActor;
  metadata?: unknown;
  publishedAt?: Date | null;
  lastError?: string | null;
}) {
  const now = new Date();

  const release = await params.tx.catalogRelease.upsert({
    where: { sourceVersionId: params.sourceVersionId },
    create: {
      entityType: params.entityType,
      entityId: params.entityId,
      sourceVersionId: params.sourceVersionId,
      status: params.status,
      changeNote: params.changeNote ?? null,
      scheduledFor: params.scheduledFor ?? null,
      requestedById: params.actor?.id ?? null,
      requestedByEmail: params.actor?.email ?? null,
      approvedById: params.status === 'approved' ? (params.actor?.id ?? null) : null,
      approvedByEmail: params.status === 'approved' ? (params.actor?.email ?? null) : null,
      publishedById: params.status === 'published' ? (params.actor?.id ?? null) : null,
      publishedByEmail: params.status === 'published' ? (params.actor?.email ?? null) : null,
      publishedAt: params.status === 'published' ? (params.publishedAt ?? now) : null,
      lastError: params.lastError ?? null,
      metadata: asJsonValue(params.metadata),
    },
    update: {
      status: params.status,
      changeNote: params.changeNote ?? undefined,
      scheduledFor: params.status === 'scheduled' ? (params.scheduledFor ?? null) : undefined,
      approvedById:
        params.status === 'approved' || params.status === 'published'
          ? (params.actor?.id ?? null)
          : undefined,
      approvedByEmail:
        params.status === 'approved' || params.status === 'published'
          ? (params.actor?.email ?? null)
          : undefined,
      publishedById: params.status === 'published' ? (params.actor?.id ?? null) : undefined,
      publishedByEmail: params.status === 'published' ? (params.actor?.email ?? null) : undefined,
      publishedAt:
        params.status === 'published'
          ? (params.publishedAt ?? now)
          : params.status === 'failed'
            ? null
            : undefined,
      lastError:
        params.lastError ?? (params.status === 'failed' ? 'Release execution failed.' : null),
      metadata: asJsonValue(params.metadata),
    },
    include: {
      approvals: {
        orderBy: { createdAt: 'desc' },
        take: 6,
      },
    },
  });

  return serializeCatalogRelease(release);
}

export async function createCatalogRelease(params: {
  tx?: PrismaScope;
  entityType: string;
  entityId: string;
  sourceVersionId?: string | null;
  status: CatalogReleaseStatus;
  changeNote?: string | null;
  scheduledFor?: Date | null;
  actor?: CatalogReleaseActor;
  metadata?: unknown;
}) {
  const tx = params.tx ?? prisma;

  if (params.sourceVersionId) {
    return upsertCatalogReleaseBySourceVersion({
      tx,
      entityType: params.entityType,
      entityId: params.entityId,
      sourceVersionId: params.sourceVersionId,
      status: params.status,
      changeNote: params.changeNote,
      scheduledFor: params.scheduledFor,
      actor: params.actor,
      metadata: params.metadata,
    });
  }

  const release = await tx.catalogRelease.create({
    data: {
      entityType: params.entityType,
      entityId: params.entityId,
      status: params.status,
      changeNote: params.changeNote ?? null,
      scheduledFor: params.scheduledFor ?? null,
      requestedById: params.actor?.id ?? null,
      requestedByEmail: params.actor?.email ?? null,
      metadata: asJsonValue(params.metadata),
    },
    include: {
      approvals: {
        orderBy: { createdAt: 'desc' },
        take: 6,
      },
    },
  });

  return serializeCatalogRelease(release);
}

export async function updateCatalogReleaseStatus(params: {
  tx?: PrismaScope;
  releaseId: string;
  status: CatalogReleaseStatus;
  changeNote?: string | null;
  scheduledFor?: Date | null;
  actor?: CatalogReleaseActor;
  publishedAt?: Date | null;
  metadata?: unknown;
  lastError?: string | null;
}) {
  const tx = params.tx ?? prisma;
  const now = new Date();

  const updated = await tx.catalogRelease.update({
    where: { id: params.releaseId },
    data: {
      status: params.status,
      changeNote: params.changeNote ?? undefined,
      scheduledFor: params.status === 'scheduled' ? (params.scheduledFor ?? null) : undefined,
      approvedById:
        params.status === 'approved' || params.status === 'published'
          ? (params.actor?.id ?? null)
          : undefined,
      approvedByEmail:
        params.status === 'approved' || params.status === 'published'
          ? (params.actor?.email ?? null)
          : undefined,
      publishedById: params.status === 'published' ? (params.actor?.id ?? null) : undefined,
      publishedByEmail: params.status === 'published' ? (params.actor?.email ?? null) : undefined,
      publishedAt:
        params.status === 'published'
          ? (params.publishedAt ?? now)
          : params.status === 'failed'
            ? null
            : undefined,
      metadata: asJsonValue(params.metadata),
      lastError:
        params.lastError ?? (params.status === 'failed' ? 'Release execution failed.' : null),
    },
    include: {
      approvals: {
        orderBy: { createdAt: 'desc' },
        take: 6,
      },
    },
  });

  return serializeCatalogRelease(updated);
}

export async function listCatalogReleases(params?: {
  tx?: PrismaScope;
  entityType?: string;
  entityId?: string;
  status?: string;
  limit?: number;
}) {
  const tx = params?.tx ?? prisma;

  const releases = await tx.catalogRelease.findMany({
    where: {
      ...(params?.entityType ? { entityType: params.entityType } : {}),
      ...(params?.entityId ? { entityId: params.entityId } : {}),
      ...(params?.status ? { status: params.status } : {}),
    },
    include: {
      approvals: {
        orderBy: { createdAt: 'desc' },
        take: 6,
      },
    },
    orderBy:
      params?.status === 'scheduled'
        ? [{ scheduledFor: 'asc' }, { createdAt: 'desc' }]
        : [{ createdAt: 'desc' }],
    take: Math.max(1, Math.min(params?.limit ?? 25, 200)),
  });

  return releases.map((release) => serializeCatalogRelease(release));
}
