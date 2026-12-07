-- The walkthrough: where each player is in it, and when they finished or skipped it (everyone gets it once)
ALTER TABLE "user_prefs" ADD COLUMN "tour_step" TEXT;
ALTER TABLE "user_prefs" ADD COLUMN "tour_done_at" TIMESTAMPTZ;
