-- Add TourOption model
-- Migration: add_tour_options

CREATE TABLE "TourOption" (
    "id"              TEXT NOT NULL,
    "tourId"          TEXT NOT NULL,
    "title"           TEXT NOT NULL,
    "description"     TEXT,
    "price"           DOUBLE PRECISION NOT NULL,
    "originalPrice"   DOUBLE PRECISION,
    "discountPct"     INTEGER,
    "pricingType"     TEXT NOT NULL DEFAULT 'PER_PERSON',
    "isPopular"       BOOLEAN NOT NULL DEFAULT false,
    "greetingLang"    TEXT,
    "meetingPoint"    TEXT,
    "cancellationHrs" INTEGER,
    "reserveNowPay"   BOOLEAN NOT NULL DEFAULT true,
    "sortOrder"       INT NOT NULL DEFAULT 0,
    "status"          TEXT NOT NULL DEFAULT 'active',
    "createdAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"       TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TourOption_pkey" PRIMARY KEY ("id")
);

-- Foreign key
ALTER TABLE "TourOption" ADD CONSTRAINT "TourOption_tourId_fkey"
    FOREIGN KEY ("tourId") REFERENCES "Tour"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Indexes
CREATE INDEX "TourOption_tourId_status_idx"   ON "TourOption"("tourId", "status");
CREATE INDEX "TourOption_tourId_sortOrder_idx" ON "TourOption"("tourId", "sortOrder");
