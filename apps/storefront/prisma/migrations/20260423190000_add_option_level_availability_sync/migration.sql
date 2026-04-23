-- Add option-level availability and reservation linkage

ALTER TABLE "CartReservation"
ADD COLUMN "optionId" TEXT;

ALTER TABLE "CartReservation"
ADD CONSTRAINT "CartReservation_optionId_fkey"
FOREIGN KEY ("optionId") REFERENCES "TourOption"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "CartReservation_tourId_optionId_date_idx"
ON "CartReservation"("tourId", "optionId", "date");

CREATE TABLE "TourOptionAvailability" (
    "id" TEXT NOT NULL,
    "tourId" TEXT NOT NULL,
    "optionId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "totalSlots" INTEGER NOT NULL,
    "bookedSlots" INTEGER NOT NULL DEFAULT 0,
    "isBlocked" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TourOptionAvailability_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "TourOptionAvailability"
ADD CONSTRAINT "TourOptionAvailability_tourId_fkey"
FOREIGN KEY ("tourId") REFERENCES "Tour"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "TourOptionAvailability"
ADD CONSTRAINT "TourOptionAvailability_optionId_fkey"
FOREIGN KEY ("optionId") REFERENCES "TourOption"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "TourOptionAvailability_optionId_date_key"
ON "TourOptionAvailability"("optionId", "date");

CREATE INDEX "TourOptionAvailability_tourId_date_idx"
ON "TourOptionAvailability"("tourId", "date");

CREATE INDEX "TourOptionAvailability_optionId_date_idx"
ON "TourOptionAvailability"("optionId", "date");
