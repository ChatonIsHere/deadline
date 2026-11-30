-- A crew fund: members put money in, rent comes out of it

-- CreateTable
CREATE TABLE "crew_fund_entries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "crew_id" UUID NOT NULL,
    "amount" INTEGER NOT NULL,
    "note" TEXT,
    "runner_id" UUID,
    "by_name" TEXT,
    "by_user_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crew_fund_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "crew_fund_entries_crew_id_created_at_idx" ON "crew_fund_entries"("crew_id", "created_at");

-- AddForeignKey
ALTER TABLE "crew_fund_entries" ADD CONSTRAINT "crew_fund_entries_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

