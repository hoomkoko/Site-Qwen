ALTER TABLE "GalleryImage"
ADD COLUMN "mediaType" "MediaType" NOT NULL DEFAULT 'IMAGE';

UPDATE "GalleryImage"
SET "mediaType" = CASE
  WHEN "mimeType" LIKE 'video/%'
    OR "url" ~* '\.(mp4|mov|webm|ogg|ogv|m4v)(\?.*)?$'
    THEN 'VIDEO'::"MediaType"
  ELSE 'IMAGE'::"MediaType"
END;

CREATE INDEX "GalleryImage_mediaType_isDeleted_idx" ON "GalleryImage"("mediaType", "isDeleted");
