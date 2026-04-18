-- Add category visibility, ordering, and media fields for super-admin taxonomy parity
ALTER TABLE "TourCategory"
ADD COLUMN "image" TEXT,
ADD COLUMN "isVisible" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "orderIndex" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX "TourCategory_orderIndex_idx" ON "TourCategory"("orderIndex");
CREATE INDEX "TourCategory_isVisible_orderIndex_idx" ON "TourCategory"("isVisible", "orderIndex");
