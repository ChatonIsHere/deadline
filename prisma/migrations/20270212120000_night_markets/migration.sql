-- A Fixer's monthly Night Market (shared/night-market.ts)
-- CreateTable
CREATE TABLE "night_markets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "runner_id" UUID NOT NULL,
    "month" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "where" TEXT NOT NULL DEFAULT '',
    "rolls" JSONB NOT NULL,
    "midnight_items" TEXT NOT NULL DEFAULT '',
    "note" TEXT NOT NULL DEFAULT '',
    "posted_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "night_markets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "night_markets_runner_id_month_key" ON "night_markets"("runner_id", "month");

-- AddForeignKey
ALTER TABLE "night_markets" ADD CONSTRAINT "night_markets_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
