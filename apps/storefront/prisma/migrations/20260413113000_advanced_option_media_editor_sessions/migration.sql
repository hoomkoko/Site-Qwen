-- Add advanced option modeling, media automation metadata, and editor presence leases
ALTER TABLE "TourOption"
ADD COLUMN "scheduleRules" JSONB,
ADD COLUMN "capacityRules" JSONB,
ADD COLUMN "policyOverrides" JSONB;

ALTER TABLE "GalleryImage"
ADD COLUMN "aspectRatio" DOUBLE PRECISION,
ADD COLUMN "aspectLabel" TEXT,
ADD COLUMN "dominantOrientation" TEXT,
ADD COLUMN "contentHash" TEXT,
ADD COLUMN "perceptualHash" TEXT,
ADD COLUMN "automation" JSONB;

CREATE INDEX "GalleryImage_contentHash_idx" ON "GalleryImage"("contentHash");
CREATE INDEX "GalleryImage_perceptualHash_idx" ON "GalleryImage"("perceptualHash");
CREATE INDEX "GalleryImage_aspectLabel_dominantOrientation_idx"
ON "GalleryImage"("aspectLabel", "dominantOrientation");

CREATE TABLE "CatalogEditorSession" (
  "id" TEXT NOT NULL,
  "entityType" TEXT NOT NULL,
  "entityId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "userEmail" TEXT,
  "userName" TEXT,
  "status" TEXT NOT NULL DEFAULT 'active',
  "leaseExpiresAt" TIMESTAMP(3) NOT NULL,
  "lastHeartbeatAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "CatalogEditorSession_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CatalogEditorSession_entityType_entityId_userId_key"
ON "CatalogEditorSession"("entityType", "entityId", "userId");

CREATE INDEX "CatalogEditorSession_entityType_entityId_leaseExpiresAt_idx"
ON "CatalogEditorSession"("entityType", "entityId", "leaseExpiresAt");

CREATE INDEX "CatalogEditorSession_status_leaseExpiresAt_idx"
ON "CatalogEditorSession"("status", "leaseExpiresAt");

CREATE INDEX "CatalogEditorSession_userId_leaseExpiresAt_idx"
ON "CatalogEditorSession"("userId", "leaseExpiresAt");
