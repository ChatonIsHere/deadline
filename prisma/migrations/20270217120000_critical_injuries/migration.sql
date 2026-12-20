-- Critical Injuries a runner has between sessions, until they're Treated
CREATE TABLE "critical_injuries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "runner_id" UUID NOT NULL,
    "injury" TEXT,
    "name" TEXT NOT NULL,
    "location" TEXT NOT NULL DEFAULT 'Body',
    "dv" INTEGER NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "gig_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "treated_at" TIMESTAMPTZ(3),
    "treated_by" TEXT,
    "treated_who" TEXT NOT NULL DEFAULT '',
    "treated_cost" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "critical_injuries_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "critical_injuries_runner_id_idx" ON "critical_injuries"("runner_id");
CREATE INDEX "critical_injuries_gig_id_idx" ON "critical_injuries"("gig_id");

ALTER TABLE "critical_injuries" ADD CONSTRAINT "critical_injuries_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "critical_injuries" ADD CONSTRAINT "critical_injuries_gig_id_fkey" FOREIGN KEY ("gig_id") REFERENCES "gigs"("id") ON DELETE SET NULL ON UPDATE CASCADE;
