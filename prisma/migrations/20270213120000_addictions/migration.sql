-- A runner's addictions (shared/addictions.ts)
-- CreateTable
CREATE TABLE "addictions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "runner_id" UUID NOT NULL,
    "entry" TEXT,
    "name" TEXT NOT NULL,
    "effect" TEXT NOT NULL DEFAULT '',
    "note" TEXT NOT NULL DEFAULT '',
    "cured_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "addictions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "addictions_runner_id_idx" ON "addictions"("runner_id");

-- AddForeignKey
ALTER TABLE "addictions" ADD CONSTRAINT "addictions_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
