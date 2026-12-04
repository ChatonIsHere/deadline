-- Payment plans: a loan with no money handed over at the start. A seller offers a buyer something
-- (gear, commissioned work) to pay for over time, maybe with a deposit up front, maybe starting
-- only once it's delivered. Before delivery either side can call it off.
CREATE TYPE "loan_kind" AS ENUM ('loan', 'plan');
-- offered: the seller's offer, the buyer's to answer. building: agreed, waiting on delivery.
-- called_off: off before delivery; nothing more is owed.
ALTER TYPE "loan_status" ADD VALUE 'offered';
ALTER TYPE "loan_status" ADD VALUE 'building';
ALTER TYPE "loan_status" ADD VALUE 'called_off';

ALTER TABLE "loans"
    ADD COLUMN "kind" "loan_kind" NOT NULL DEFAULT 'loan',
    ADD COLUMN "deposit" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN "on_delivery" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "delivered_at" TIMESTAMPTZ(3),
    ADD COLUMN "call_off_note" TEXT,
    ADD COLUMN "called_off_by" TEXT,
    ADD COLUMN "deposit_refunded" INTEGER,
    ADD CONSTRAINT "loans_deposit_check" CHECK ("deposit" >= 0 AND "deposit" < "amount"),
    ADD CONSTRAINT "loans_called_off_by_check" CHECK ("called_off_by" IS NULL OR "called_off_by" IN ('borrower', 'lender')),
    ADD CONSTRAINT "loans_deposit_refunded_check" CHECK ("deposit_refunded" IS NULL OR ("deposit_refunded" >= 0 AND "deposit_refunded" <= "deposit"));
