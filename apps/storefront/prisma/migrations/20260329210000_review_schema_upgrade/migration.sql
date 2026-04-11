-- Review Schema Upgrade: rename columns + add new fields + create ReviewRating & ReviewPhoto

-- Step 1: Add new columns with defaults
ALTER TABLE "Review" ADD COLUMN "overallRating" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "Review" ADD COLUMN "title" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Review" ADD COLUMN "content" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Review" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE "Review" ADD COLUMN "verified" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Review" ADD COLUMN "helpfulCount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Review" ADD COLUMN "unhelpfulCount" INTEGER NOT NULL DEFAULT 0;

-- Step 2: Migrate data from old columns to new columns
UPDATE "Review" SET "overallRating" = CAST("rating" AS DOUBLE PRECISION);
UPDATE "Review" SET "content" = COALESCE("comment", '');
UPDATE "Review" SET "status" = CASE WHEN "isApproved" = true THEN 'approved' ELSE 'pending' END;

-- Step 3: Drop old indexes that reference old columns
DROP INDEX IF EXISTS "Review_tourId_isApproved_idx";

-- Step 4: Drop old columns
ALTER TABLE "Review" DROP COLUMN "rating";
ALTER TABLE "Review" DROP COLUMN "comment";
ALTER TABLE "Review" DROP COLUMN "isApproved";

-- Step 5: Create new indexes
CREATE INDEX "Review_tourId_status_idx" ON "Review"("tourId", "status");
CREATE INDEX "Review_userId_idx" ON "Review"("userId");
CREATE INDEX "Review_createdAt_idx" ON "Review"("createdAt");

-- Step 6: Create ReviewRating table
CREATE TABLE "ReviewRating" (
    "id" TEXT NOT NULL,
    "reviewId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "score" INTEGER NOT NULL,

    CONSTRAINT "ReviewRating_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ReviewRating_reviewId_category_key" ON "ReviewRating"("reviewId", "category");
CREATE INDEX "ReviewRating_reviewId_idx" ON "ReviewRating"("reviewId");

ALTER TABLE "ReviewRating" ADD CONSTRAINT "ReviewRating_reviewId_fkey"
    FOREIGN KEY ("reviewId") REFERENCES "Review"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Step 7: Create ReviewPhoto table
CREATE TABLE "ReviewPhoto" (
    "id" TEXT NOT NULL,
    "reviewId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReviewPhoto_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ReviewPhoto_reviewId_idx" ON "ReviewPhoto"("reviewId");

ALTER TABLE "ReviewPhoto" ADD CONSTRAINT "ReviewPhoto_reviewId_fkey"
    FOREIGN KEY ("reviewId") REFERENCES "Review"("id") ON DELETE CASCADE ON UPDATE CASCADE;
