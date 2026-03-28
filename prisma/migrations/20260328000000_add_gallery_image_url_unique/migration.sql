-- AlterTable: add unique constraint to GalleryImage.url
ALTER TABLE "GalleryImage" ADD CONSTRAINT "GalleryImage_url_key" UNIQUE ("url");
