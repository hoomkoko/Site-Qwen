ALTER TABLE "TourCategory"
ADD COLUMN "color" TEXT;

UPDATE "TourCategory"
SET "color" = CASE "slug"
  WHEN 'sunset-cruises' THEN '#f59e0b'
  WHEN 'dinner-shows' THEN '#8b5cf6'
  WHEN 'private-yachts' THEN '#1e3a5f'
  WHEN 'city-tours' THEN '#309cc7'
  WHEN 'activities' THEN '#10b981'
  WHEN 'day-trips' THEN '#f97316'
  WHEN 'cultural' THEN '#ec4899'
  WHEN 'adventure' THEN '#ef4444'
  ELSE "color"
END
WHERE "slug" IN (
  'sunset-cruises',
  'dinner-shows',
  'private-yachts',
  'city-tours',
  'activities',
  'day-trips',
  'cultural',
  'adventure'
);
