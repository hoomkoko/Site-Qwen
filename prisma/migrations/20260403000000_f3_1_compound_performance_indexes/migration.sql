-- F3-1: Compound Performance Indexes
-- Booking: slot hesaplama, cron cleanup, callback duplicate check
-- EmailQueue: processing batch fetch
-- FraudEvent: velocity check (compound replaces single-column)

-- Booking compound indexes
CREATE INDEX IF NOT EXISTS "Booking_tourId_bookingDate_idx" ON "Booking"("tourId", "bookingDate");
CREATE INDEX IF NOT EXISTS "Booking_status_createdAt_idx" ON "Booking"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "Booking_paymentStatus_idx" ON "Booking"("paymentStatus");

-- EmailQueue compound index
CREATE INDEX IF NOT EXISTS "EmailQueue_status_retryCount_idx" ON "EmailQueue"("status", "retryCount");

-- FraudEvent: replace single-column with compound indexes
DROP INDEX IF EXISTS "FraudEvent_ip_idx";
DROP INDEX IF EXISTS "FraudEvent_userId_idx";
CREATE INDEX IF NOT EXISTS "FraudEvent_ip_createdAt_idx" ON "FraudEvent"("ip", "createdAt");
CREATE INDEX IF NOT EXISTS "FraudEvent_userId_createdAt_idx" ON "FraudEvent"("userId", "createdAt");
