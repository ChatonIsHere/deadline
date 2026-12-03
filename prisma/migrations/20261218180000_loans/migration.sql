-- Loans between runners: an account lends (its pool, with the lender's terms), runners ask for loans from it,
-- and the lender approves, sends back new terms for the borrower to say yes to, or declines. Borrowers pay back by hand
ALTER TYPE "bank_entry_kind" ADD VALUE 'loan';
ALTER TYPE "bank_entry_kind" ADD VALUE 'repayment';

CREATE TYPE "loan_repayment" AS ENUM ('monthly', 'end');
CREATE TYPE "loan_status" AS ENUM ('requested', 'countered', 'declined', 'cancelled', 'active', 'repaid', 'forgiven');
CREATE TYPE "loan_entry_kind" AS ENUM ('principal', 'interest', 'repayment', 'forgiven');

CREATE TABLE "loan_pools" (
    "account_id" UUID NOT NULL,
    "interest" INTEGER NOT NULL DEFAULT 0,
    "term_months" INTEGER NOT NULL DEFAULT 3,
    "repayment" "loan_repayment" NOT NULL DEFAULT 'monthly',
    "max" INTEGER NOT NULL,
    "auto_max" INTEGER,
    "note" TEXT NOT NULL DEFAULT '',
    "open" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "loan_pools_pkey" PRIMARY KEY ("account_id"),
    CONSTRAINT "loan_pools_interest" CHECK ("interest" BETWEEN 0 AND 100),
    CONSTRAINT "loan_pools_term" CHECK ("term_months" BETWEEN 1 AND 60),
    CONSTRAINT "loan_pools_max" CHECK ("max" >= 1),
    CONSTRAINT "loan_pools_auto_max" CHECK ("auto_max" IS NULL OR "auto_max" BETWEEN 1 AND "max")
);
ALTER TABLE "loan_pools" ADD CONSTRAINT "loan_pools_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "bank_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "loans" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "account_id" UUID NOT NULL,
    "borrower_id" UUID NOT NULL,
    "lender_runner_id" UUID,
    "status" "loan_status" NOT NULL DEFAULT 'requested',
    "amount" INTEGER NOT NULL,
    "interest" INTEGER NOT NULL,
    "term_months" INTEGER NOT NULL,
    "repayment" "loan_repayment" NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "counter_note" TEXT,
    "started_at" TIMESTAMPTZ(3),
    "interest_for" TEXT,
    "reminded" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decided_at" TIMESTAMPTZ(3),
    CONSTRAINT "loans_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "loans_amount" CHECK ("amount" >= 1),
    CONSTRAINT "loans_interest" CHECK ("interest" BETWEEN 0 AND 100),
    CONSTRAINT "loans_term" CHECK ("term_months" BETWEEN 1 AND 60)
);
CREATE INDEX "loans_account_id_idx" ON "loans"("account_id");
CREATE INDEX "loans_borrower_id_idx" ON "loans"("borrower_id");
-- One open request per borrower per pool
CREATE UNIQUE INDEX "loans_one_open" ON "loans"("account_id", "borrower_id") WHERE "status" IN ('requested', 'countered');
ALTER TABLE "loans" ADD CONSTRAINT "loans_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "bank_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "loans" ADD CONSTRAINT "loans_borrower_id_fkey" FOREIGN KEY ("borrower_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "loans" ADD CONSTRAINT "loans_lender_runner_id_fkey" FOREIGN KEY ("lender_runner_id") REFERENCES "runners"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "loan_entries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "loan_id" UUID NOT NULL,
    "kind" "loan_entry_kind" NOT NULL,
    "amount" INTEGER NOT NULL,
    "period" TEXT,
    "account_id" UUID,
    "by_user_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "loan_entries_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "loan_entries_loan_id_idx" ON "loan_entries"("loan_id");
-- Interest once a month
CREATE UNIQUE INDEX "loan_entries_interest_once" ON "loan_entries"("loan_id", "period") WHERE "kind" = 'interest';
ALTER TABLE "loan_entries" ADD CONSTRAINT "loan_entries_loan_id_fkey" FOREIGN KEY ("loan_id") REFERENCES "loans"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "loan_entries" ADD CONSTRAINT "loan_entries_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "bank_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
