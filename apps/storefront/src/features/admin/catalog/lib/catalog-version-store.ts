import type { Prisma, PrismaClient } from '@/generated/prisma';
import { prisma } from '@/lib/prisma';

type PrismaScope = PrismaClient | Prisma.TransactionClient;

export type CatalogVersionEntityType = 'Tour' | 'TourOption' | 'GalleryImage' | 'Homepage';
export type CatalogVersionStatus =
  | 'draft'
  | 'in_review'
  | 'approved'
  | 'scheduled'
  | 'published'
  | 'archived'
  | 'rollback';

export const catalogDraftWorkspaceStatuses = [
  'draft',
  'in_review',
  'approved',
  'scheduled',
] as const;

export function isDraftWorkspaceVersionStatus(status: string | null | undefined) {
  return catalogDraftWorkspaceStatuses.includes(
    (status ?? '') as (typeof catalogDraftWorkspaceStatuses)[number]
  );
}

type JsonRecord = Record<string, unknown>;

type CatalogVersionModel = {
  id: string;
  entityType: string;
  entityId: string;
  parentEntityType: string | null;
  parentEntityId: string | null;
  versionNumber: number;
  status: string;
  snapshot: unknown;
  diffSummary: unknown;
  changeNote: string | null;
  createdById: string | null;
  createdByEmail: string | null;
  publishedAt: Date | null;
  scheduledFor: Date | null;
  rolledBackFromVersion: string | null;
  createdAt: Date;
};

export function normalizeCatalogSnapshot(value: unknown): JsonRecord {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (JSON.parse(JSON.stringify(value)) as JsonRecord)
    : {};
}

export function summarizeCatalogChange(before: unknown, after: unknown) {
  const beforeSnapshot = normalizeCatalogSnapshot(before);
  const afterSnapshot = normalizeCatalogSnapshot(after);

  const keys = Array.from(
    new Set([...Object.keys(beforeSnapshot), ...Object.keys(afterSnapshot)]).values()
  ).sort();

  const changedFields = keys.filter(
    (key) => JSON.stringify(beforeSnapshot[key]) !== JSON.stringify(afterSnapshot[key])
  );

  return {
    changedFields,
    totalChangedFields: changedFields.length,
    beforeStatus: typeof beforeSnapshot.status === 'string' ? beforeSnapshot.status : undefined,
    afterStatus: typeof afterSnapshot.status === 'string' ? afterSnapshot.status : undefined,
    beforeTitle: typeof beforeSnapshot.title === 'string' ? beforeSnapshot.title : undefined,
    afterTitle: typeof afterSnapshot.title === 'string' ? afterSnapshot.title : undefined,
  };
}

async function getNextCatalogVersionNumber(
  tx: PrismaScope,
  entityType: CatalogVersionEntityType,
  entityId: string
) {
  const latest = await tx.catalogEntityVersion.findFirst({
    where: { entityType, entityId },
    orderBy: { versionNumber: 'desc' },
    select: { versionNumber: true },
  });

  return (latest?.versionNumber ?? 0) + 1;
}

export async function createCatalogEntityVersion(params: {
  tx: PrismaScope;
  entityType: CatalogVersionEntityType;
  entityId: string;
  snapshot: unknown;
  before?: unknown;
  status: CatalogVersionStatus;
  changeNote?: string | null;
  createdById?: string | null;
  createdByEmail?: string | null;
  parentEntityType?: CatalogVersionEntityType | null;
  parentEntityId?: string | null;
  publishedAt?: Date | null;
  scheduledFor?: Date | null;
  rolledBackFromVersion?: string | null;
}) {
  const versionNumber = await getNextCatalogVersionNumber(
    params.tx,
    params.entityType,
    params.entityId
  );

  const version = await params.tx.catalogEntityVersion.create({
    data: {
      entityType: params.entityType,
      entityId: params.entityId,
      parentEntityType: params.parentEntityType ?? null,
      parentEntityId: params.parentEntityId ?? null,
      versionNumber,
      status: params.status,
      snapshot: normalizeCatalogSnapshot(params.snapshot) as Prisma.InputJsonValue,
      diffSummary: summarizeCatalogChange(params.before, params.snapshot) as Prisma.InputJsonValue,
      changeNote: params.changeNote ?? null,
      createdById: params.createdById ?? null,
      createdByEmail: params.createdByEmail ?? null,
      publishedAt: params.publishedAt ?? null,
      scheduledFor: params.scheduledFor ?? null,
      rolledBackFromVersion: params.rolledBackFromVersion ?? null,
    },
  });

  return serializeCatalogEntityVersion(version);
}

export function serializeCatalogEntityVersion(version: CatalogVersionModel) {
  return {
    id: version.id,
    entityType: version.entityType,
    entityId: version.entityId,
    parentEntityType: version.parentEntityType,
    parentEntityId: version.parentEntityId,
    versionNumber: version.versionNumber,
    status: version.status,
    snapshot: normalizeCatalogSnapshot(version.snapshot),
    diffSummary:
      version.diffSummary && typeof version.diffSummary === 'object'
        ? (version.diffSummary as JsonRecord)
        : null,
    changeNote: version.changeNote,
    createdById: version.createdById,
    createdByEmail: version.createdByEmail,
    publishedAt: version.publishedAt?.toISOString() ?? null,
    scheduledFor: version.scheduledFor?.toISOString() ?? null,
    rolledBackFromVersion: version.rolledBackFromVersion,
    createdAt: version.createdAt.toISOString(),
  };
}

export async function listCatalogEntityVersions(params: {
  tx?: PrismaScope;
  entityType: CatalogVersionEntityType;
  entityId: string;
  includeChildren?: boolean;
  limit?: number;
}) {
  const tx = params.tx ?? prisma;

  const where = params.includeChildren
    ? {
        OR: [
          { entityType: params.entityType, entityId: params.entityId },
          {
            parentEntityType: params.entityType,
            parentEntityId: params.entityId,
          },
        ],
      }
    : {
        entityType: params.entityType,
        entityId: params.entityId,
      };

  const versions = await tx.catalogEntityVersion.findMany({
    where,
    orderBy: [{ createdAt: 'desc' }, { versionNumber: 'desc' }],
    take: params.limit ?? 12,
  });

  return versions.map((version) => serializeCatalogEntityVersion(version));
}

export async function getCatalogEntityVersionSnapshot(versionId: string, tx: PrismaScope = prisma) {
  const version = await tx.catalogEntityVersion.findUnique({
    where: { id: versionId },
  });

  if (!version) {
    return null;
  }

  return {
    version: serializeCatalogEntityVersion(version),
    snapshot: normalizeCatalogSnapshot(version.snapshot),
  };
}

export async function getLatestCatalogEntityVersion(params: {
  tx?: PrismaScope;
  entityType: CatalogVersionEntityType;
  entityId: string;
  statuses?: readonly CatalogVersionStatus[];
}) {
  const tx = params.tx ?? prisma;

  const version = await tx.catalogEntityVersion.findFirst({
    where: {
      entityType: params.entityType,
      entityId: params.entityId,
      ...(params.statuses?.length ? { status: { in: [...params.statuses] } } : {}),
    },
    orderBy: [{ createdAt: 'desc' }, { versionNumber: 'desc' }],
  });

  return version ? serializeCatalogEntityVersion(version) : null;
}

export async function listLatestCatalogEntityVersionsByParent(params: {
  tx?: PrismaScope;
  entityType: CatalogVersionEntityType;
  parentEntityType: CatalogVersionEntityType;
  parentEntityId: string;
  statuses?: readonly CatalogVersionStatus[];
}) {
  const tx = params.tx ?? prisma;

  const versions = await tx.catalogEntityVersion.findMany({
    where: {
      entityType: params.entityType,
      parentEntityType: params.parentEntityType,
      parentEntityId: params.parentEntityId,
      ...(params.statuses?.length ? { status: { in: [...params.statuses] } } : {}),
    },
    orderBy: [{ createdAt: 'desc' }, { versionNumber: 'desc' }],
  });

  const latestByEntityId = new Map<string, ReturnType<typeof serializeCatalogEntityVersion>>();

  for (const version of versions) {
    if (!latestByEntityId.has(version.entityId)) {
      latestByEntityId.set(version.entityId, serializeCatalogEntityVersion(version));
    }
  }

  return [...latestByEntityId.values()];
}
