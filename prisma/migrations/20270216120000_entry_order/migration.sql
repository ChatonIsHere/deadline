-- The order entries were written in. Rows from one transaction share their created_at, so the two
-- halves of a transfer need this to come back in the same order every time.
ALTER TABLE "bank_entries" ADD COLUMN "seq" SERIAL NOT NULL;
ALTER TABLE "crew_fund_entries" ADD COLUMN "seq" SERIAL NOT NULL;
