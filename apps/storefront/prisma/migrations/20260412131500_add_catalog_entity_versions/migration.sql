CREATE TABLE "CatalogEntityVersion" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "parentEntityType" TEXT,
    "parentEntityId" TEXT,
    "versionNumber" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "snapshot" JSONB NOT NULL,
    "diffSummary" JSONB,
    "changeNote" TEXT,
    "createdById" TEXT,
    "createdByEmail" TEXT,
    "publishedAt" TIMESTAMP(3),
    "scheduledFor" TIMESTAMP(3),
    "rolledBackFromVersion" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CatalogEntityVersion_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CatalogEntityVersion_entityType_entityId_versionNumber_key"
ON "CatalogEntityVersion"("entityType", "entityId", "versionNumber");

CREATE INDEX "CatalogEntityVersion_entityType_entityId_createdAt_idx"
ON "CatalogEntityVersion"("entityType", "entityId", "createdAt");

CREATE INDEX "CatalogEntityVersion_parentEntityType_parentEntityId_createdAt_idx"
ON "CatalogEntityVersion"("parentEntityType", "parentEntityId", "createdAt");

CREATE INDEX "CatalogEntityVersion_status_scheduledFor_idx"
ON "CatalogEntityVersion"("status", "scheduledFor");
