-- How money coming in to a crew as a whole is divided between its accounts (founders set it)
CREATE TABLE "crew_income_splits" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "crew_id" UUID NOT NULL,
    "crew_account_id" UUID NOT NULL,
    "kind" "pay_split_kind" NOT NULL DEFAULT 'percent',
    "position" INTEGER NOT NULL DEFAULT 0,
    "percent" INTEGER,
    CONSTRAINT "crew_income_splits_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "crew_income_splits_crew_id_crew_account_id_key" ON "crew_income_splits"("crew_id", "crew_account_id");
CREATE INDEX "crew_income_splits_crew_account_id_idx" ON "crew_income_splits"("crew_account_id");
ALTER TABLE "crew_income_splits" ADD CONSTRAINT "crew_income_splits_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "crew_income_splits" ADD CONSTRAINT "crew_income_splits_crew_account_id_fkey" FOREIGN KEY ("crew_account_id") REFERENCES "crew_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Crew accounts a founder keeps on their own bank tab though they aren't shown to members
CREATE TABLE "crew_account_pins" (
    "user_id" TEXT NOT NULL,
    "crew_account_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "crew_account_pins_pkey" PRIMARY KEY ("user_id", "crew_account_id")
);
CREATE INDEX "crew_account_pins_crew_account_id_idx" ON "crew_account_pins"("crew_account_id");
ALTER TABLE "crew_account_pins" ADD CONSTRAINT "crew_account_pins_crew_account_id_fkey" FOREIGN KEY ("crew_account_id") REFERENCES "crew_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Gig pay to a crew goes to the crew as a whole (its income split), not one of its accounts
ALTER TABLE "pay_splits" ADD COLUMN "crew_id" UUID;
-- Exactly one of: one of the runner's accounts, their rent share, a crew as a whole
ALTER TABLE "pay_splits" DROP CONSTRAINT "pay_splits_one_place";
ALTER TABLE "pay_splits" ADD CONSTRAINT "pay_splits_one_place" CHECK ((("account_id" IS NOT NULL)::int + ("crew_account_id" IS NOT NULL)::int + ("crew_id" IS NOT NULL)::int) = 1);
CREATE UNIQUE INDEX "pay_splits_runner_id_crew_id_key" ON "pay_splits"("runner_id", "crew_id");
CREATE INDEX "pay_splits_crew_id_idx" ON "pay_splits"("crew_id");
ALTER TABLE "pay_splits" ADD CONSTRAINT "pay_splits_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Existing splits into a crew's accounts become one split to that crew (percents added up, a
-- percent kept over a priority), except into the runner's own rent share, which stays theirs
CREATE TEMP TABLE "moved" AS
SELECT p."id", a."crew_id",
    ROW_NUMBER() OVER (PARTITION BY p."runner_id", a."crew_id" ORDER BY (p."kind" = 'percent') DESC, p."position", p."id") AS "n",
    SUM(CASE WHEN p."kind" = 'percent' THEN p."percent" ELSE 0 END) OVER (PARTITION BY p."runner_id", a."crew_id") AS "total"
FROM "pay_splits" p
JOIN "crew_accounts" a ON a."id" = p."crew_account_id"
WHERE NOT (a."bills" AND NOT a."primary" AND EXISTS (SELECT 1 FROM "crew_rent_shares" s WHERE s."crew_account_id" = p."crew_account_id" AND s."runner_id" = p."runner_id"));
DELETE FROM "pay_splits" WHERE "id" IN (SELECT "id" FROM "moved" WHERE "n" > 1);
UPDATE "pay_splits" p SET "crew_id" = m."crew_id", "crew_account_id" = NULL, "percent" = CASE WHEN p."kind" = 'percent' THEN LEAST(m."total", 100) ELSE NULL END
FROM "moved" m WHERE m."id" = p."id" AND m."n" = 1;
DROP TABLE "moved";
