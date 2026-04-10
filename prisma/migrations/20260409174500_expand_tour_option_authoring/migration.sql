-- Expand TourOption for launch-ready authoring
ALTER TABLE "TourOption"
ADD COLUMN "childPrice" DOUBLE PRECISION,
ADD COLUMN "isDefault" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "languages" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "timeSlots" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "summaryBullets" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "availabilityNote" TEXT,
ADD COLUMN "meetingOverride" JSONB,
ADD COLUMN "pricingTiers" JSONB;

CREATE INDEX "TourOption_tourId_isDefault_idx" ON "TourOption"("tourId", "isDefault");
