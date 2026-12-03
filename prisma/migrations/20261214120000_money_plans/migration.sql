-- Bills from an account of the runner's choosing, goals on accounts, crews with more than one
-- account, gig pay split between accounts, and admins' discounts on living costs.

ALTER TABLE "bank_holders" ADD COLUMN "bills" BOOLEAN NOT NULL DEFAULT false;
-- One bills account per runner
CREATE UNIQUE INDEX "bank_holders_one_bills" ON "bank_holders"("runner_id") WHERE "bills";

ALTER TABLE "bank_accounts" ADD COLUMN "goal" INTEGER;

CREATE TABLE "crew_accounts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "crew_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "goal" INTEGER,
    "primary" BOOLEAN NOT NULL DEFAULT false,
    "bills" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closed_at" TIMESTAMPTZ(3),

    CONSTRAINT "crew_accounts_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "crew_accounts_crew_id_idx" ON "crew_accounts"("crew_id");
ALTER TABLE "crew_accounts" ADD CONSTRAINT "crew_accounts_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- One primary and one bills account per crew
CREATE UNIQUE INDEX "crew_accounts_one_primary" ON "crew_accounts"("crew_id") WHERE "primary";
CREATE UNIQUE INDEX "crew_accounts_one_bills" ON "crew_accounts"("crew_id") WHERE "bills";

-- Every crew's fund becomes its first account, with what was in it
INSERT INTO "crew_accounts" ("crew_id", "name", "primary", "bills", "created_at")
SELECT "id", 'Crew fund', true, true, "created_at" FROM "crews";

ALTER TABLE "crew_fund_entries" ADD COLUMN "account_id" UUID;
UPDATE "crew_fund_entries" e SET "account_id" = a."id" FROM "crew_accounts" a WHERE a."crew_id" = e."crew_id";
ALTER TABLE "crew_fund_entries" ALTER COLUMN "account_id" SET NOT NULL;
CREATE INDEX "crew_fund_entries_account_id_created_at_idx" ON "crew_fund_entries"("account_id", "created_at");
ALTER TABLE "crew_fund_entries" ADD CONSTRAINT "crew_fund_entries_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "crew_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "pay_splits" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "runner_id" UUID NOT NULL,
    "account_id" UUID,
    "crew_account_id" UUID,
    "percent" INTEGER NOT NULL,

    CONSTRAINT "pay_splits_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "pay_splits_one_place" CHECK (("account_id" IS NULL) <> ("crew_account_id" IS NULL)),
    CONSTRAINT "pay_splits_percent" CHECK ("percent" BETWEEN 1 AND 100)
);
CREATE UNIQUE INDEX "pay_splits_runner_id_account_id_key" ON "pay_splits"("runner_id", "account_id");
CREATE UNIQUE INDEX "pay_splits_runner_id_crew_account_id_key" ON "pay_splits"("runner_id", "crew_account_id");
CREATE INDEX "pay_splits_account_id_idx" ON "pay_splits"("account_id");
CREATE INDEX "pay_splits_crew_account_id_idx" ON "pay_splits"("crew_account_id");
ALTER TABLE "pay_splits" ADD CONSTRAINT "pay_splits_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "pay_splits" ADD CONSTRAINT "pay_splits_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "bank_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "pay_splits" ADD CONSTRAINT "pay_splits_crew_account_id_fkey" FOREIGN KEY ("crew_account_id") REFERENCES "crew_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "cost_discounts" (
    "key" TEXT NOT NULL,
    "rent" INTEGER NOT NULL,
    "lifestyle" INTEGER NOT NULL,

    CONSTRAINT "cost_discounts_pkey" PRIMARY KEY ("key")
);
