-- Phase 2: TourAvailability, CartReservation, CancellationPolicy + full-text search + isGuest

-- AddColumn: User.isGuest
ALTER TABLE "User" ADD COLUMN "isGuest" BOOLEAN NOT NULL DEFAULT false;

-- AddColumn: Tour.search_vector (tsvector for full-text search)
ALTER TABLE "Tour" ADD COLUMN "search_vector" tsvector;

-- CreateTable: TourAvailability
CREATE TABLE "TourAvailability" (
    "id" TEXT NOT NULL,
    "tourId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "totalSlots" INTEGER NOT NULL,
    "bookedSlots" INTEGER NOT NULL DEFAULT 0,
    "isBlocked" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TourAvailability_pkey" PRIMARY KEY ("id")
);

-- CreateTable: CartReservation
CREATE TABLE "CartReservation" (
    "id" TEXT NOT NULL,
    "cartItemId" TEXT NOT NULL,
    "tourId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "slots" INTEGER NOT NULL DEFAULT 1,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CartReservation_pkey" PRIMARY KEY ("id")
);

-- CreateTable: CancellationPolicy
CREATE TABLE "CancellationPolicy" (
    "id" TEXT NOT NULL,
    "tourId" TEXT NOT NULL,
    "freeCancelHours" INTEGER NOT NULL DEFAULT 48,
    "partialHours" INTEGER NOT NULL DEFAULT 24,
    "partialRefund" DOUBLE PRECISION NOT NULL DEFAULT 50,
    "noRefundHours" INTEGER NOT NULL DEFAULT 12,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CancellationPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateIndex: TourAvailability
CREATE UNIQUE INDEX "TourAvailability_tourId_date_key" ON "TourAvailability"("tourId", "date");
CREATE INDEX "TourAvailability_tourId_date_idx" ON "TourAvailability"("tourId", "date");
CREATE INDEX "TourAvailability_date_idx" ON "TourAvailability"("date");

-- CreateIndex: CartReservation
CREATE UNIQUE INDEX "CartReservation_cartItemId_key" ON "CartReservation"("cartItemId");
CREATE INDEX "CartReservation_expiresAt_idx" ON "CartReservation"("expiresAt");
CREATE INDEX "CartReservation_tourId_date_idx" ON "CartReservation"("tourId", "date");

-- CreateIndex: CancellationPolicy
CREATE UNIQUE INDEX "CancellationPolicy_tourId_key" ON "CancellationPolicy"("tourId");

-- AddForeignKey: TourAvailability → Tour
ALTER TABLE "TourAvailability" ADD CONSTRAINT "TourAvailability_tourId_fkey"
    FOREIGN KEY ("tourId") REFERENCES "Tour"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey: CartReservation → Tour
ALTER TABLE "CartReservation" ADD CONSTRAINT "CartReservation_tourId_fkey"
    FOREIGN KEY ("tourId") REFERENCES "Tour"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey: CartReservation → CartItem
ALTER TABLE "CartReservation" ADD CONSTRAINT "CartReservation_cartItemId_fkey"
    FOREIGN KEY ("cartItemId") REFERENCES "CartItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey: CancellationPolicy → Tour
ALTER TABLE "CancellationPolicy" ADD CONSTRAINT "CancellationPolicy_tourId_fkey"
    FOREIGN KEY ("tourId") REFERENCES "Tour"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Populate search_vector for existing tours
UPDATE "Tour"
SET "search_vector" = to_tsvector(
    'simple',
    coalesce("title", '') || ' ' ||
    coalesce("description", '') || ' ' ||
    coalesce("durationText", '')
);

-- Trigger function: auto-update search_vector on INSERT/UPDATE
CREATE OR REPLACE FUNCTION update_tour_search_vector()
RETURNS trigger AS $$
BEGIN
    NEW.search_vector := to_tsvector(
        'simple',
        coalesce(NEW.title, '') || ' ' ||
        coalesce(NEW.description, '') || ' ' ||
        coalesce(NEW."durationText", '')
    );
    RETURN NEW;
END
$$ LANGUAGE plpgsql;

-- Trigger: fires BEFORE INSERT OR UPDATE on Tour
CREATE TRIGGER tour_search_vector_update
    BEFORE INSERT OR UPDATE ON "Tour"
    FOR EACH ROW EXECUTE FUNCTION update_tour_search_vector();

-- GIN index for fast tsvector search
CREATE INDEX "Tour_search_vector_idx" ON "Tour" USING gin("search_vector");
