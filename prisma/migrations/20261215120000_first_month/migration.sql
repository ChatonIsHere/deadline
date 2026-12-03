-- A new runner's first month's rent, when they didn't start in a cube hotel
ALTER TABLE "downtime_entries" ADD COLUMN "first" BOOLEAN NOT NULL DEFAULT false;
