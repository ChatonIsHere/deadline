-- The Mission Kit's Humanity Loss and Gain: incidents, and each month's Long Term Environmental Effects
ALTER TYPE "humanity_kind" ADD VALUE 'incident';
ALTER TYPE "humanity_kind" ADD VALUE 'environment';

ALTER TABLE "humanity_entries" ADD COLUMN "effects" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
