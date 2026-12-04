-- Wills: money left to a crew can go into one of its accounts in particular (none: its primary).
-- If that account has closed by the time the will is read, it goes to the primary.
ALTER TABLE "will_bequests" ADD COLUMN "heir_crew_account_id" UUID;
ALTER TABLE "will_bequests" ADD CONSTRAINT "will_bequests_heir_crew_account_id_fkey" FOREIGN KEY ("heir_crew_account_id") REFERENCES "crew_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "will_bequests" ADD CONSTRAINT "will_bequests_crew_account" CHECK ("heir_crew_account_id" IS NULL OR "heir_crew_id" IS NOT NULL);
