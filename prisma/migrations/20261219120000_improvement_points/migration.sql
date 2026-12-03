-- Improvement Points: what a runner has to spend, and all they've earned since tracking started.
-- Both empty until their player sets where they're at.
CREATE TYPE "ip_kind" AS ENUM ('set', 'gig', 'spend', 'role', 'correct');

ALTER TABLE "runners" ADD COLUMN "ip" INTEGER, ADD COLUMN "ip_earned" INTEGER;
ALTER TABLE "runners" ADD CONSTRAINT "runners_ip_check" CHECK (("ip" IS NULL) = ("ip_earned" IS NULL) AND ("ip" IS NULL OR ("ip" >= 0 AND "ip" <= "ip_earned")));

CREATE TABLE "ip_entries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "runner_id" UUID NOT NULL,
    "amount" INTEGER NOT NULL,
    "kind" "ip_kind" NOT NULL,
    "gig_id" UUID,
    "note" TEXT,
    "created_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ip_entries_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ip_entries_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ip_entries_gig_id_fkey" FOREIGN KEY ("gig_id") REFERENCES "gigs"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "ip_entries_runner_id_created_at_idx" ON "ip_entries"("runner_id", "created_at");
-- A gig pays a runner's IP once
CREATE UNIQUE INDEX "ip_entries_gig_once" ON "ip_entries"("runner_id", "gig_id") WHERE "kind" = 'gig';
