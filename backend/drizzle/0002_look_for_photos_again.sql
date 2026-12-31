-- The first photo search turned away Wikimedia's resized pictures, so places were
-- marked as having no photo. Look once more.
UPDATE "trips" SET "photo_checked" = false WHERE "photo" IS NULL;--> statement-breakpoint
UPDATE "stops" SET "photo_checked" = false WHERE "photo" IS NULL;
