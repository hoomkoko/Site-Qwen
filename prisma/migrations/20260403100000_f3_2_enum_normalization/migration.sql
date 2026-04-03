-- F3-2: Enum Normalization Migration
-- Converts String columns to proper PostgreSQL enums with data migration

-- ============================================================
-- 1) DiscountType enum for PromoCode
-- ============================================================
DO $$ BEGIN
  CREATE TYPE "DiscountType" AS ENUM ('PERCENTAGE', 'FIXED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Data migration: normalize "PERCENT" → "PERCENTAGE"
UPDATE "PromoCode" SET "discountType" = 'PERCENTAGE' WHERE "discountType" = 'PERCENT';

-- Convert column from String to Enum (only if still text)
DO $$ BEGIN
  ALTER TABLE "PromoCode" ALTER COLUMN "discountType" TYPE "DiscountType" USING "discountType"::"DiscountType";
EXCEPTION WHEN others THEN NULL;
END $$;

-- ============================================================
-- 2) EmailStatus enum for EmailQueue
-- ============================================================
DO $$ BEGIN
  CREATE TYPE "EmailStatus" AS ENUM ('PENDING', 'PROCESSING', 'SENT', 'FAILED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Data migration: lowercase → UPPERCASE
UPDATE "EmailQueue" SET "status" = 'PENDING' WHERE "status" = 'pending';
UPDATE "EmailQueue" SET "status" = 'PROCESSING' WHERE "status" = 'processing';
UPDATE "EmailQueue" SET "status" = 'SENT' WHERE "status" = 'sent';
UPDATE "EmailQueue" SET "status" = 'FAILED' WHERE "status" = 'failed';

-- Convert column from String to Enum
DO $$ BEGIN
  ALTER TABLE "EmailQueue" ALTER COLUMN "status" DROP DEFAULT;
  ALTER TABLE "EmailQueue" ALTER COLUMN "status" TYPE "EmailStatus" USING "status"::"EmailStatus";
  ALTER TABLE "EmailQueue" ALTER COLUMN "status" SET DEFAULT 'PENDING';
EXCEPTION WHEN others THEN NULL;
END $$;

-- ============================================================
-- 3) PaymentStatus enum for Booking
-- ============================================================
DO $$ BEGIN
  CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'REFUNDED', 'EXPIRED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Data migration: NULL → "PENDING"
UPDATE "Booking" SET "paymentStatus" = 'PENDING' WHERE "paymentStatus" IS NULL;

-- Convert column from String? to Enum (NOT NULL)
DO $$ BEGIN
  ALTER TABLE "Booking" ALTER COLUMN "paymentStatus" DROP DEFAULT;
  ALTER TABLE "Booking" ALTER COLUMN "paymentStatus" SET NOT NULL;
  ALTER TABLE "Booking" ALTER COLUMN "paymentStatus" TYPE "PaymentStatus" USING "paymentStatus"::"PaymentStatus";
  ALTER TABLE "Booking" ALTER COLUMN "paymentStatus" SET DEFAULT 'PENDING';
EXCEPTION WHEN others THEN NULL;
END $$;

-- ============================================================
-- 4) RefundStatus enum + Refund model
-- ============================================================
DO $$ BEGIN
  CREATE TYPE "RefundStatus" AS ENUM ('PENDING', 'APPROVED', 'PROCESSED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "Refund" (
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
CREATE INDEX IF NOT EXISTS "Refund_bookingId_idx" ON "Refund"("bookingId");
CREATE INDEX IF NOT EXISTS "Refund_status_idx" ON "Refund"("status");

-- Foreign key
DO $$ BEGIN
  ALTER TABLE "Refund" ADD CONSTRAINT "Refund_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
