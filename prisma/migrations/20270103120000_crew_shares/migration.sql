-- Which crew accounts members see, and what each member may take out of one a week
ALTER TABLE "crew_accounts" ADD COLUMN "shown" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "crew_accounts" ADD COLUMN "member_limit" INTEGER;

-- Members' shares of the HQ rent, in the crew's rent account
CREATE TABLE "crew_rent_shares" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "crew_account_id" UUID NOT NULL,
    "runner_id" UUID NOT NULL,
    "mode" TEXT NOT NULL,
    "value" INTEGER,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "crew_rent_shares_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "crew_rent_shares_crew_account_id_runner_id_key" ON "crew_rent_shares"("crew_account_id", "runner_id");
CREATE INDEX "crew_rent_shares_runner_id_idx" ON "crew_rent_shares"("runner_id");
ALTER TABLE "crew_rent_shares" ADD CONSTRAINT "crew_rent_shares_crew_account_id_fkey" FOREIGN KEY ("crew_account_id") REFERENCES "crew_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "crew_rent_shares" ADD CONSTRAINT "crew_rent_shares_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Whose rent share money in the rent account counts toward
ALTER TABLE "crew_fund_entries" ADD COLUMN "share_runner_id" UUID;
CREATE INDEX "crew_fund_entries_account_id_share_runner_id_idx" ON "crew_fund_entries"("account_id", "share_runner_id");
ALTER TABLE "crew_fund_entries" ADD CONSTRAINT "crew_fund_entries_share_runner_id_fkey" FOREIGN KEY ("share_runner_id") REFERENCES "runners"("id") ON DELETE SET NULL ON UPDATE CASCADE;
