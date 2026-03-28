-- Add structured PDP content storage for tours
ALTER TABLE "Tour"
ADD COLUMN "tourContent" JSONB;