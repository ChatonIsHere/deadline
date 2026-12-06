-- Roll with Quinn: players who switch it on can have the board roll through Quinn (the Dox Box
-- dice bot) instead of rolling themselves. Their choice, the Dox Box campaign rolls post to,
-- what an activity rolls and what for, and on a downtime entry the roll to make and what it came to.
CREATE TYPE "activity_roll_use" AS ENUM ('none', 'humanity', 'pay');

ALTER TABLE "user_prefs" ADD COLUMN "quinn_dice" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "settings" ADD COLUMN "quinn_campaign_id" TEXT;

ALTER TABLE "downtime_activities" ADD COLUMN "dice" TEXT;
ALTER TABLE "downtime_activities" ADD COLUMN "roll_use" "activity_roll_use" NOT NULL DEFAULT 'none';

ALTER TABLE "downtime_entries" ADD COLUMN "activity_id" UUID;
ALTER TABLE "downtime_entries" ADD COLUMN "roll" JSONB;
ALTER TABLE "downtime_entries" ADD COLUMN "rolled_at" TIMESTAMPTZ(3);
ALTER TABLE "downtime_entries" ADD COLUMN "banked_at" TIMESTAMPTZ(3);
ALTER TABLE "downtime_entries" ADD CONSTRAINT "downtime_entries_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "downtime_activities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- The built-in ones roll what they say: a hustle's 1d6 for pay by rank, therapy's Humanity back
UPDATE "downtime_activities" SET "dice" = '1d6', "roll_use" = 'pay' WHERE "built_in" AND "name" = 'Hustle';
UPDATE "downtime_activities" SET "dice" = '2d6', "roll_use" = 'humanity' WHERE "built_in" AND "name" = 'Therapy: standard Humanity Loss';
UPDATE "downtime_activities" SET "dice" = '4d6', "roll_use" = 'humanity' WHERE "built_in" AND "name" = 'Therapy: extreme Humanity Loss';

-- Pay rolled for an activity (a hustle), banked from the downtime log
ALTER TYPE "bank_entry_kind" ADD VALUE 'downtime';
