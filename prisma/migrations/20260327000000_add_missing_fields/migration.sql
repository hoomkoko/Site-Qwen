-- Migration: add_missing_fields
-- Adds new fields to Booking, Tour, User, GalleryImage models
-- and creates the PromoCode model

-- Booking: bookingDate
ALTER TABLE "Booking" ADD COLUMN "bookingDate" TIMESTAMP(3);

-- Tour: otaPrice, importantInfo, bookingQuestions, addons
ALTER TABLE "Tour" ADD COLUMN "otaPrice" DOUBLE PRECISION;
ALTER TABLE "Tour" ADD COLUMN "importantInfo" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Tour" ADD COLUMN "bookingQuestions" JSONB;
ALTER TABLE "Tour" ADD COLUMN "addons" JSONB;

-- User: verificationToken, loyaltyPoints
ALTER TABLE "User" ADD COLUMN "verificationToken" TEXT;
ALTER TABLE "User" ADD COLUMN "loyaltyPoints" INTEGER NOT NULL DEFAULT 0;

-- GalleryImage: author
ALTER TABLE "GalleryImage" ADD COLUMN "author" TEXT;

-- PromoCode model
CREATE TABLE "PromoCode" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "discountType" TEXT NOT NULL,
    "discountValue" DOUBLE PRECISION NOT NULL,
    "maxUses" INTEGER,
    "usedCount" INTEGER NOT NULL DEFAULT 0,
    "validFrom" TIMESTAMP(3),
    "validUntil" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PromoCode_pkey" PRIMARY KEY ("id")
);

-- Unique index on PromoCode.code
CREATE UNIQUE INDEX "PromoCode_code_key" ON "PromoCode"("code");
