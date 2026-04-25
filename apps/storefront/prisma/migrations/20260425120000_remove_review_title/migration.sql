-- Review titles are no longer collected or displayed. Review content now acts as
-- the visual identifier in admin surfaces.
ALTER TABLE "Review" DROP COLUMN IF EXISTS "title";
