-- Reputation and its history (shared/reputation.ts)
-- AlterTable
ALTER TABLE "runners" ADD COLUMN "reputation" INTEGER,
ADD COLUMN "reputation_uncool" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "reputation_entries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "runner_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "level" INTEGER NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "uncool" BOOLEAN NOT NULL DEFAULT false,
    "replaced" BOOLEAN NOT NULL DEFAULT false,
    "by_user_id" TEXT,
    "by_name" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reputation_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "reputation_entries_runner_id_created_at_idx" ON "reputation_entries"("runner_id", "created_at");

-- AddForeignKey
ALTER TABLE "reputation_entries" ADD CONSTRAINT "reputation_entries_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
