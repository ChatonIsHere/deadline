-- Wills leave belongings as well as money, and wait for an admin before anything changes hands
ALTER TABLE "runners"
    ADD COLUMN "will_rest_runner_id" UUID,
    ADD COLUMN "will_rest_crew_id" UUID,
    ADD COLUMN "will_waiting_at" TIMESTAMPTZ(3),
    ADD COLUMN "will_outcome" JSONB NOT NULL DEFAULT '[]',
    ADD CONSTRAINT "runners_will_rest_runner_id_fkey" FOREIGN KEY ("will_rest_runner_id") REFERENCES "runners"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    ADD CONSTRAINT "runners_will_rest_crew_id_fkey" FOREIGN KEY ("will_rest_crew_id") REFERENCES "crews"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "runners_will_waiting_at_idx" ON "runners"("will_waiting_at");

-- Who has it if the heir can't
ALTER TABLE "will_bequests"
    ADD COLUMN "backup_runner_id" UUID,
    ADD COLUMN "backup_crew_id" UUID,
    ADD CONSTRAINT "will_bequests_backup_runner_id_fkey" FOREIGN KEY ("backup_runner_id") REFERENCES "runners"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    ADD CONSTRAINT "will_bequests_backup_crew_id_fkey" FOREIGN KEY ("backup_crew_id") REFERENCES "crews"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- One belonging left to someone, or files to delete
CREATE TABLE "will_gifts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "runner_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "target_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "erase" BOOLEAN NOT NULL DEFAULT false,
    "heir_runner_id" UUID,
    "heir_crew_id" UUID,
    "backup_runner_id" UUID,
    "backup_crew_id" UUID,
    CONSTRAINT "will_gifts_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "will_gifts_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "will_gifts_heir_runner_id_fkey" FOREIGN KEY ("heir_runner_id") REFERENCES "runners"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "will_gifts_heir_crew_id_fkey" FOREIGN KEY ("heir_crew_id") REFERENCES "crews"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "will_gifts_backup_runner_id_fkey" FOREIGN KEY ("backup_runner_id") REFERENCES "runners"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "will_gifts_backup_crew_id_fkey" FOREIGN KEY ("backup_crew_id") REFERENCES "crews"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "will_gifts_runner_id_kind_target_id_key" ON "will_gifts"("runner_id", "kind", "target_id");
