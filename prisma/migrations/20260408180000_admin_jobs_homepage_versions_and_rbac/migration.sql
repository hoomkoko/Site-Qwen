-- Persisted admin jobs, homepage version history, and expanded admin role enum

-- ============================================================
-- 1) Expand Role enum for granular admin permissions
-- ============================================================
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'SUPER_ADMIN';
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'EDITOR';
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'OPERATIONS_MANAGER';
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'SUPPORT_AGENT';
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'FINANCE_VIEWER';
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'CONTENT_MANAGER';

-- ============================================================
-- 2) Admin job runs
-- ============================================================
DO $$ BEGIN
  CREATE TYPE "AdminJobRunStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "AdminJobRun" (
  "id" TEXT NOT NULL,
  "jobKey" TEXT NOT NULL,
  "jobLabel" TEXT NOT NULL,
  "status" "AdminJobRunStatus" NOT NULL DEFAULT 'PENDING',
  "sourceEndpoint" TEXT,
  "startedById" TEXT,
  "startedByEmail" TEXT,
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completedAt" TIMESTAMP(3),
  "recordsTouched" INTEGER,
  "failureReason" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "AdminJobRun_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "AdminJobRun_jobKey_startedAt_idx" ON "AdminJobRun"("jobKey", "startedAt");
CREATE INDEX IF NOT EXISTS "AdminJobRun_status_startedAt_idx" ON "AdminJobRun"("status", "startedAt");
CREATE INDEX IF NOT EXISTS "AdminJobRun_createdAt_idx" ON "AdminJobRun"("createdAt");

-- ============================================================
-- 3) Homepage version history
-- ============================================================
CREATE TABLE IF NOT EXISTS "HomepageVersion" (
  "id" TEXT NOT NULL,
  "versionNumber" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'published',
  "snapshot" JSONB NOT NULL,
  "changeSummary" JSONB,
  "createdById" TEXT,
  "createdByEmail" TEXT,
  "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "rolledBackFromVersion" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "HomepageVersion_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "HomepageVersion_versionNumber_key" ON "HomepageVersion"("versionNumber");
CREATE INDEX IF NOT EXISTS "HomepageVersion_publishedAt_idx" ON "HomepageVersion"("publishedAt");
CREATE INDEX IF NOT EXISTS "HomepageVersion_status_publishedAt_idx" ON "HomepageVersion"("status", "publishedAt");
