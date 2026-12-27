-- A rent account: whose home's rent it pays (its main renter, or owner), with no holders. Money in it is tagged with whose share it counts toward
ALTER TABLE "bank_accounts" ADD COLUMN "rent_for_id" UUID;
CREATE UNIQUE INDEX "bank_accounts_rent_for_id_key" ON "bank_accounts"("rent_for_id");
ALTER TABLE "bank_accounts" ADD CONSTRAINT "bank_accounts_rent_for_id_fkey" FOREIGN KEY ("rent_for_id") REFERENCES "runners"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "bank_entries" ADD COLUMN "share_runner_id" UUID;
CREATE INDEX "bank_entries_share_runner_id_idx" ON "bank_entries"("share_runner_id");
-- A month's home rent when it's paid apart from the rest (out of a rent account, or to a landlord), who it goes to, and what's been paid of the month
ALTER TABLE "downtime_entries" ADD COLUMN "rent_part" INTEGER,
ADD COLUMN "landlord_id" UUID,
ADD COLUMN "payments" JSONB;
-- An owner can charge for rooms in a place they bought from now. Until they do, nobody's costs change: rooms there have had no rent
UPDATE "runner_rooms" SET "mode" = 'rest', "value" = NULL, "ask_mode" = NULL, "ask_value" = NULL
WHERE "host_id" IN (SELECT "runner_id" FROM "properties" WHERE "home" AND "owned" AND "runner_id" IS NOT NULL);
