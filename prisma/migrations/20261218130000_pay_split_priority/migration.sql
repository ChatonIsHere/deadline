-- Gig pay: priority accounts fill up to their goals in order first, then percentage shares split what's left
CREATE TYPE "pay_split_kind" AS ENUM ('priority', 'percent');

ALTER TABLE "pay_splits"
    ADD COLUMN "kind" "pay_split_kind" NOT NULL DEFAULT 'percent',
    ADD COLUMN "position" INTEGER NOT NULL DEFAULT 0,
    ALTER COLUMN "percent" DROP NOT NULL,
    DROP CONSTRAINT "pay_splits_percent";

ALTER TABLE "pay_splits"
    ADD CONSTRAINT "pay_splits_percent" CHECK ("percent" IS NULL OR "percent" BETWEEN 1 AND 100),
    -- Shares have a percent; priority accounts don't
    ADD CONSTRAINT "pay_splits_kind_percent" CHECK (("kind"::text = 'percent') = ("percent" IS NOT NULL));

-- Today's order: the biggest share first
UPDATE "pay_splits" s SET "position" = o.n
FROM (SELECT "id", row_number() OVER (PARTITION BY "runner_id" ORDER BY "percent" DESC, "id") - 1 AS n FROM "pay_splits") o
WHERE o."id" = s."id";
