ALTER TABLE "GalleryImage"
ADD COLUMN "width" INTEGER,
ADD COLUMN "height" INTEGER,
ADD COLUMN "fileSize" INTEGER,
ADD COLUMN "mimeType" TEXT,
ADD COLUMN "uploadSource" TEXT,
ADD COLUMN "isDeleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "deletedAt" TIMESTAMP(3);

ALTER TABLE "TourLocation"
ADD COLUMN "latitude" DOUBLE PRECISION,
ADD COLUMN "longitude" DOUBLE PRECISION,
ADD COLUMN "timezone" TEXT;

ALTER TABLE "Post"
ADD COLUMN "canonicalUrl" TEXT,
ADD COLUMN "ogImage" TEXT;

CREATE INDEX "GalleryImage_isDeleted_createdAt_idx" ON "GalleryImage"("isDeleted", "createdAt");

UPDATE "GalleryImage"
SET "uploadSource" = CASE
  WHEN "url" LIKE '/uploads/%' THEN 'admin-upload'
  ELSE 'library'
END,
"mimeType" = CASE
  WHEN "url" LIKE '%.webp' THEN 'image/webp'
  WHEN "url" LIKE '%.png' THEN 'image/png'
  WHEN "url" LIKE '%.avif' THEN 'image/avif'
  WHEN "url" LIKE '%.gif' THEN 'image/gif'
  WHEN "url" LIKE '%.jpg' OR "url" LIKE '%.jpeg' THEN 'image/jpeg'
  ELSE "mimeType"
END
WHERE "uploadSource" IS NULL;

UPDATE "Post"
SET "ogImage" = "image"
WHERE "ogImage" IS NULL AND "image" IS NOT NULL;
