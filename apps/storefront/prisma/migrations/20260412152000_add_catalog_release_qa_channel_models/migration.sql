CREATE TABLE "CatalogRelease" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "sourceVersionId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "changeNote" TEXT,
    "scheduledFor" TIMESTAMP(3),
    "requestedById" TEXT,
    "requestedByEmail" TEXT,
    "approvedById" TEXT,
    "approvedByEmail" TEXT,
    "publishedById" TEXT,
    "publishedByEmail" TEXT,
    "publishedAt" TIMESTAMP(3),
    "lastError" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CatalogRelease_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CatalogReleaseApproval" (
    "id" TEXT NOT NULL,
    "releaseId" TEXT NOT NULL,
    "decision" TEXT NOT NULL,
    "note" TEXT,
    "actorId" TEXT,
    "actorEmail" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CatalogReleaseApproval_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CatalogQaIssue" (
    "id" TEXT NOT NULL,
    "issueKey" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "parentEntityId" TEXT,
    "severity" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'open',
    "firstDetectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastDetectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    "resolutionNote" TEXT,
    "resolvedById" TEXT,
    "resolvedByEmail" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CatalogQaIssue_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CatalogChannelMapping" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "parentEntityId" TEXT,
    "channelCode" TEXT NOT NULL,
    "externalRef" TEXT NOT NULL,
    "mappingStatus" TEXT NOT NULL DEFAULT 'pending',
    "readiness" TEXT NOT NULL DEFAULT 'watch',
    "notes" TEXT,
    "attributes" JSONB,
    "createdById" TEXT,
    "createdByEmail" TEXT,
    "updatedById" TEXT,
    "updatedByEmail" TEXT,
    "lastSyncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CatalogChannelMapping_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CatalogRelease_entityType_entityId_createdAt_idx"
ON "CatalogRelease"("entityType", "entityId", "createdAt");

CREATE INDEX "CatalogRelease_status_scheduledFor_idx"
ON "CatalogRelease"("status", "scheduledFor");

CREATE UNIQUE INDEX "CatalogRelease_sourceVersionId_key"
ON "CatalogRelease"("sourceVersionId");

CREATE INDEX "CatalogReleaseApproval_releaseId_createdAt_idx"
ON "CatalogReleaseApproval"("releaseId", "createdAt");

CREATE INDEX "CatalogReleaseApproval_decision_createdAt_idx"
ON "CatalogReleaseApproval"("decision", "createdAt");

CREATE UNIQUE INDEX "CatalogQaIssue_issueKey_key"
ON "CatalogQaIssue"("issueKey");

CREATE INDEX "CatalogQaIssue_entityType_entityId_status_idx"
ON "CatalogQaIssue"("entityType", "entityId", "status");

CREATE INDEX "CatalogQaIssue_severity_status_updatedAt_idx"
ON "CatalogQaIssue"("severity", "status", "updatedAt");

CREATE INDEX "CatalogQaIssue_status_lastDetectedAt_idx"
ON "CatalogQaIssue"("status", "lastDetectedAt");

CREATE UNIQUE INDEX "CatalogChannelMapping_entityType_entityId_channelCode_key"
ON "CatalogChannelMapping"("entityType", "entityId", "channelCode");

CREATE INDEX "CatalogChannelMapping_parentEntityId_entityType_updatedAt_idx"
ON "CatalogChannelMapping"("parentEntityId", "entityType", "updatedAt");

CREATE INDEX "CatalogChannelMapping_channelCode_mappingStatus_updatedAt_idx"
ON "CatalogChannelMapping"("channelCode", "mappingStatus", "updatedAt");

ALTER TABLE "CatalogRelease"
ADD CONSTRAINT "CatalogRelease_sourceVersionId_fkey"
FOREIGN KEY ("sourceVersionId")
REFERENCES "CatalogEntityVersion"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;

ALTER TABLE "CatalogReleaseApproval"
ADD CONSTRAINT "CatalogReleaseApproval_releaseId_fkey"
FOREIGN KEY ("releaseId")
REFERENCES "CatalogRelease"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
