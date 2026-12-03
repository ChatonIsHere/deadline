-- Loans: a fee charged when the loan starts (a percent of it, on top of what's owed), and whether
-- the interest a month compounds (on everything owed) or is simple (on what's left of the loan itself).
CREATE TYPE "loan_interest" AS ENUM ('compound', 'simple');
ALTER TYPE "loan_entry_kind" ADD VALUE 'fee';

ALTER TABLE "loan_pools"
    ADD COLUMN "fee" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN "interest_style" "loan_interest" NOT NULL DEFAULT 'compound',
    ADD CONSTRAINT "loan_pools_fee_check" CHECK ("fee" >= 0 AND "fee" <= 100);
ALTER TABLE "loans"
    ADD COLUMN "fee" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN "interest_style" "loan_interest" NOT NULL DEFAULT 'compound',
    ADD CONSTRAINT "loans_fee_check" CHECK ("fee" >= 0 AND "fee" <= 100);
