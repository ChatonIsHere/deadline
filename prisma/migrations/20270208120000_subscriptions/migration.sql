-- Subscriptions on the month start's bill, and the unpaid-lifestyle clock (shared/subscriptions.ts)
-- AlterTable
ALTER TABLE "downtime_entries" ADD COLUMN "subscriptions" INTEGER,
ADD COLUMN "renewed" JSONB,
ADD COLUMN "starving_at" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "subscriptions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "runner_id" UUID NOT NULL,
    "entry" TEXT,
    "name" TEXT NOT NULL,
    "cost" INTEGER NOT NULL,
    "period" TEXT NOT NULL,
    "covered" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT NOT NULL DEFAULT '',
    "paid_through" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "subscriptions_runner_id_idx" ON "subscriptions"("runner_id");

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
