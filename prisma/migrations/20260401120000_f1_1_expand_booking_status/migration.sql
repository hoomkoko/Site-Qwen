-- AlterEnum: Add EXPIRED, REFUND_PENDING, REFUNDED values to BookingStatus
-- These additions are safe and backward-compatible (PostgreSQL only allows ADD VALUE, not REMOVE VALUE)
ALTER TYPE "BookingStatus" ADD VALUE IF NOT EXISTS 'EXPIRED';
ALTER TYPE "BookingStatus" ADD VALUE IF NOT EXISTS 'REFUND_PENDING';
ALTER TYPE "BookingStatus" ADD VALUE IF NOT EXISTS 'REFUNDED';
