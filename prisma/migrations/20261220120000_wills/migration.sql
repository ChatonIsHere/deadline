-- Wills: where a runner's money goes when they die (fixed sums first, then percentages of what's
-- left, each to a runner or a crew), and what they write about everything else.
ALTER TYPE "bank_entry_kind" ADD VALUE 'inheritance';
CREATE TYPE "will_kind" AS ENUM ('fixed', 'percent');

ALTER TABLE "runners" ADD COLUMN "will_note" TEXT NOT NULL DEFAULT '', ADD COLUMN "will_read_at" TIMESTAMPTZ(3);

CREATE TABLE "will_bequests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "runner_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "kind" "will_kind" NOT NULL,
    "amount" INTEGER NOT NULL,
    "heir_runner_id" UUID,
    "heir_crew_id" UUID,
    -- What it came to when the will was read
    "paid" INTEGER,
    CONSTRAINT "will_bequests_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "will_bequests_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "will_bequests_heir_runner_id_fkey" FOREIGN KEY ("heir_runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "will_bequests_heir_crew_id_fkey" FOREIGN KEY ("heir_crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "will_bequests_one_heir" CHECK (("heir_runner_id" IS NULL) <> ("heir_crew_id" IS NULL)),
    CONSTRAINT "will_bequests_amount" CHECK ("amount" >= 1 AND ("kind" <> 'percent' OR "amount" <= 100))
);
CREATE INDEX "will_bequests_runner_id_position_idx" ON "will_bequests"("runner_id", "position");
