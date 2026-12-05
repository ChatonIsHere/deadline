-- Loans and payment plans run in weeks: a payment a week (or all at the end), interest a week.
-- Terms already set are converted: months x4 (at most 104 weeks), interest a quarter of the monthly
-- percent, rounded (at least 1 when there was some). A plan's 'interest from the start' fee follows its
-- interest. Loans already running start their weekly schedule now, so nothing is overdue at once.
ALTER TYPE "loan_repayment" RENAME VALUE 'monthly' TO 'weekly';

ALTER TABLE "loan_pools" RENAME COLUMN "term_months" TO "term_weeks";
UPDATE "loan_pools" SET
    "term_weeks" = LEAST("term_weeks" * 4, 104),
    "interest" = CASE WHEN "interest" > 0 THEN GREATEST(1, ROUND("interest" / 4.0))::int ELSE 0 END;
ALTER TABLE "loan_pools" ALTER COLUMN "term_weeks" SET DEFAULT 4;

ALTER TABLE "loans" RENAME COLUMN "term_months" TO "term_weeks";
ALTER TABLE "loans" ADD COLUMN "interest_weeks" INTEGER NOT NULL DEFAULT 0;
UPDATE "loans" SET
    "term_weeks" = LEAST("term_weeks" * 4, 104),
    "interest" = CASE WHEN "interest" > 0 THEN GREATEST(1, ROUND("interest" / 4.0))::int ELSE 0 END,
    "fee" = CASE WHEN "kind"::text = 'plan' AND "fee" > 0 AND "fee" = "interest" THEN GREATEST(1, ROUND("interest" / 4.0))::int ELSE "fee" END;
UPDATE "loans" SET "started_at" = now(), "reminded" = NULL WHERE "status"::text = 'active';
ALTER TABLE "loans" DROP COLUMN "interest_for";
