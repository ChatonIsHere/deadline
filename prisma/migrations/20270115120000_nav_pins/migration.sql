-- What each person pinned to their Navigation page. Null: the defaults
ALTER TABLE "user_prefs" ADD COLUMN "pins" JSONB;
