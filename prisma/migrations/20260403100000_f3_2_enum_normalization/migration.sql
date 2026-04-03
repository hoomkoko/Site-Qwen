-- F3-2: Enum Normalization Migration
-- Converts String columns to proper PostgreSQL enums with data migration

-- ============================================================
-- 1) DiscountType enum for PromoCode
-- ============================================================
CREATE TYPE "DiscountType" AS ENUM ('PERCENTAGE', 'FIXED');

-- Data migration: normalize "PERCENT" → "PERCENTAGE"
UPDATE "PromoCode" SET "discountType" = 'PERCENTAGE' WHERE "discountType" = 'PERCENT';

-- Convert column from String to Enum
ALTER TABLE "PromoCode" ALTER COLUMN "discountType" TYPE "DiscountType" USING "discountType"::"DiscountType";

-- ============================================================
-- 2) EmailStatus enum for EmailQueue
-- ============================================================
CREATE TYPE "EmailStatus" AS ENUM ('PENDING', 'PROCESSING', 'SENT', 'FAILED');

-- Data migration: lowercase → UPPERCASE
UPDATE "EmailQueue" SET "status" = 'PENDING' WHERE "status" = 'pending';
UPDATE "EmailQueue" SET "status" = 'PROCESSING' WHERE "status" = 'processing';
UPDATE "EmailQueue" SET "status" = 'SENT' WHERE "status" = 'sent';
UPDATE "EmailQueue" SET "status" = 'FAILED' WHERE "status" = 'failed';

-- Convert column from String to Enum
ALTER TABLE "EmailQueue" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "EmailQueue" ALTER COLUMN "status" TYPE "EmailStatus" USING "status"::"EmailStatus";
ALTER TABLE "EmailQueue" ALTER COLUMN "status" SET DEFAULT 'PENDING';

-- ============================================================
-- 3) PaymentStatus enum for Booking
-- ============================================================
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'REFUNDED', 'EXPIRED');

-- Data migration: NULL → "PENDING"
UPDATE "Booking" SET "paymentStatus" = 'PENDING' WHERE "paymentStatus" IS NULL;

-- Convert column from String? to Enum (NOT NULL)
ALTER TABLE "Booking" ALTER COLUMN "paymentStatus" DROP DEFAULT;
ALTER TABLE "Booking" ALTER COLUMN "paymentStatus" SET NOT NULL;
ALTER TABLE "Booking" ALTER COLUMN "paymentStatus" TYPE "PaymentStatus" USING "paymentStatus"::"PaymentStatus";
ALTER TABLE "Booking" ALTER COLUMN "paymentStatus" SET DEFAULT 'PENDING';

-- ============================================================
-- 4) RefundStatus enum + Refund model
-- ============================================================
CREATE TYPE "RefundStatus" AS ENUM ('PENDING', 'APPROVED', 'PROCESSED', 'REJECTED');

CREATE TABLE "Refund" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "reason" TEXT,
    "status" "RefundStatus" NOT NULL DEFAULT 'PENDING',
    "processedAt" TIMESTAMP(3),
    "processedBy" TEXT,
    "iyzicoRefundId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Refund_pkey" PRIMARY KEY ("id")
);

-- Indexes
CREATE INDEX "Refund_bookingId_idx" ON "Refund"("bookingId");
CREATE INDEX "Refund_status_idx" ON "Refund"("status");

-- Foreign key
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
