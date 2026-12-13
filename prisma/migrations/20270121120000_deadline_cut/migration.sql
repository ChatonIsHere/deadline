-- DEADLINE's administrative cut: one runner is paid a percent of everything gigs paid their crews
-- that month, at their month's turnover, with more for DT spent on it. A gig counts in the month it
-- was completed, so when that was is kept from now on.
ALTER TABLE "gigs" ADD COLUMN "completed_at" TIMESTAMPTZ(3);

-- Gigs finished before this: when their rewards went out (pay, IP or HQ IP), or the session, or when they were made
UPDATE "gigs" g SET "completed_at" = COALESCE(
    LEAST(
        (SELECT min(b."created_at") FROM "bank_entries" b WHERE b."gig_id" = g."id"),
        (SELECT min(i."created_at") FROM "ip_entries" i WHERE i."gig_id" = g."id"),
        (SELECT min(h."created_at") FROM "crew_hq_entries" h WHERE h."gig_id" = g."id")
    ),
    LEAST(COALESCE(g."session_end_at", g."session_at"), CURRENT_TIMESTAMP),
    g."created_at"
) WHERE g."status" = 'completed';
CREATE INDEX "gigs_completed_at_idx" ON "gigs"("completed_at");

-- One row (id 1). Percents in hundredths: 100 is 1%.
CREATE TABLE "admin_cut" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "runner_id" UUID,
    "from_month" TEXT,
    "base" INTEGER NOT NULL DEFAULT 100,
    "per_chunk" INTEGER NOT NULL DEFAULT 50,
    "chunk_dt" INTEGER NOT NULL DEFAULT 7,
    "max" INTEGER NOT NULL DEFAULT 300,
    CONSTRAINT "admin_cut_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "admin_cut_one" CHECK ("id" = 1),
    CONSTRAINT "admin_cut_amounts" CHECK ("base" BETWEEN 0 AND 10000 AND "per_chunk" BETWEEN 0 AND 10000 AND "max" BETWEEN "base" AND 10000 AND "chunk_dt" BETWEEN 1 AND 999)
);
ALTER TABLE "admin_cut" ADD CONSTRAINT "admin_cut_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "admin_cut_payouts" (
    "month" TEXT NOT NULL,
    "runner_id" UUID,
    "name" TEXT NOT NULL,
    "since" TIMESTAMPTZ(3) NOT NULL,
    "until" TIMESTAMPTZ(3) NOT NULL,
    "gigs" INTEGER NOT NULL,
    "total" BIGINT NOT NULL,
    "dt" INTEGER NOT NULL,
    "percent" INTEGER NOT NULL,
    "eb" INTEGER NOT NULL,
    "banked" TEXT,
    "note" TEXT,
    CONSTRAINT "admin_cut_payouts_pkey" PRIMARY KEY ("month")
);
CREATE INDEX "admin_cut_payouts_runner_id_idx" ON "admin_cut_payouts"("runner_id");
ALTER TABLE "admin_cut_payouts" ADD CONSTRAINT "admin_cut_payouts_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- DT spent on it
ALTER TABLE "downtime_entries" ADD COLUMN "admin_cut" BOOLEAN NOT NULL DEFAULT false;
