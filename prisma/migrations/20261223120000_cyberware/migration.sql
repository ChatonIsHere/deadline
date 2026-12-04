-- Cyberware and maximum Humanity. A runner's maximum is their starting Humanity (EMP × 10) less
-- what their installed chrome takes off it (2 a piece, 4 for borgware, 0 for chrome with no
-- Humanity Loss; any number for oddities). humanity_max stays, kept to that by the board.
CREATE TYPE "cyberware_kind" AS ENUM ('cyberware', 'borgware', 'free');
ALTER TYPE "humanity_kind" ADD VALUE 'cyberware';

ALTER TABLE "runners" ADD COLUMN "humanity_base" INTEGER;
-- Runners already tracking: their maximum so far is where they start (no chrome listed yet)
UPDATE "runners" SET "humanity_base" = "humanity_max" WHERE "humanity_max" IS NOT NULL;

CREATE TABLE "cyberware" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "runner_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "cyberware_kind" NOT NULL,
    -- What it takes off maximum Humanity while it's in
    "max_loss" INTEGER NOT NULL,
    -- The Humanity Loss rolled (or the fixed number) when it went in, as recorded
    "humanity_loss" INTEGER NOT NULL DEFAULT 0,
    "note" TEXT,
    "created_by" TEXT,
    "installed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "cyberware_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "cyberware_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "cyberware_losses" CHECK ("max_loss" >= 0 AND "humanity_loss" >= 0)
);
CREATE INDEX "cyberware_runner_id_installed_at_idx" ON "cyberware"("runner_id", "installed_at");
