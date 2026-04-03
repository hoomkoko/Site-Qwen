-- F3-1: Compound Performance Indexes + Missing EmailQueue table
-- Booking: slot hesaplama, cron cleanup, callback duplicate check
-- EmailQueue: table creation + processing batch fetch index
-- FraudEvent: velocity check (compound replaces single-column)

-- ============================================================
-- 0) Create EmailQueue table if not present (was missing from migration history)
-- ============================================================
CREATE TABLE IF NOT EXISTS "EmailQueue" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "template" TEXT NOT NULL,
    "scheduledFor" TIMESTAMP(3) NOT NULL,
    "sentAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "failureReason" TEXT,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EmailQueue_pkey" PRIMARY KEY ("id")
);

-- Basic indexes for EmailQueue
CREATE INDEX IF NOT EXISTS "EmailQueue_scheduledFor_status_idx" ON "EmailQueue"("scheduledFor", "status");
CREATE INDEX IF NOT EXISTS "EmailQueue_bookingId_idx" ON "EmailQueue"("bookingId");
CREATE INDEX IF NOT EXISTS "EmailQueue_status_idx" ON "EmailQueue"("status");

-- ============================================================
-- 1) Booking compound indexes
-- ============================================================
CREATE INDEX IF NOT EXISTS "Booking_tourId_bookingDate_idx" ON "Booking"("tourId", "bookingDate");
CREATE INDEX IF NOT EXISTS "Booking_status_createdAt_idx" ON "Booking"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "Booking_paymentStatus_idx" ON "Booking"("paymentStatus");

-- ============================================================
-- 2) EmailQueue compound index
-- ============================================================
CREATE INDEX IF NOT EXISTS "EmailQueue_status_retryCount_idx" ON "EmailQueue"("status", "retryCount");

-- ============================================================
-- 3) FraudEvent: replace single-column with compound indexes
-- ============================================================
DROP INDEX IF EXISTS "FraudEvent_ip_idx";
DROP INDEX IF EXISTS "FraudEvent_userId_idx";
CREATE INDEX IF NOT EXISTS "FraudEvent_ip_createdAt_idx" ON "FraudEvent"("ip", "createdAt");
CREATE INDEX IF NOT EXISTS "FraudEvent_userId_createdAt_idx" ON "FraudEvent"("userId", "createdAt");
