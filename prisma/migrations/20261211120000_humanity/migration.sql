-- Humanity: each runner's, and a record of its changes

-- CreateEnum
CREATE TYPE "humanity_kind" AS ENUM ('monthly', 'crew', 'change', 'set');

-- AlterTable
ALTER TABLE "runners" ADD COLUMN     "humanity" INTEGER,
ADD COLUMN     "humanity_max" INTEGER;

-- CreateTable
CREATE TABLE "humanity_entries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "runner_id" UUID NOT NULL,
    "amount" INTEGER NOT NULL,
    "kind" "humanity_kind" NOT NULL,
    "month" TEXT,
    "note" TEXT,
    "created_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "humanity_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "humanity_entries_runner_id_created_at_idx" ON "humanity_entries"("runner_id", "created_at");

-- AddForeignKey
ALTER TABLE "humanity_entries" ADD CONSTRAINT "humanity_entries_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

