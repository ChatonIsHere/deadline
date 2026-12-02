-- Monthly living costs out of the bank, for runners who bank
ALTER TYPE "bank_entry_kind" ADD VALUE 'bills';

ALTER TABLE "downtime_entries"
    ADD COLUMN "billed" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "paid_account_id" UUID,
    ADD COLUMN "paid_at" TIMESTAMPTZ(3);
