-- AlterTable
ALTER TABLE "Tour" ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'active',
ADD COLUMN     "subtitle" TEXT,
ADD COLUMN     "verticalVideo" TEXT,
ADD COLUMN     "videoUrl" TEXT;
