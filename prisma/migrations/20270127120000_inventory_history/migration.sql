-- What's been stored, taken and moved in each container, and by whom.
CREATE TABLE "inventory_log" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "crew_id" UUID,
    "runner_id" UUID,
    "container_id" UUID,
    "container_name" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "item" TEXT NOT NULL DEFAULT '',
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "was" TEXT NOT NULL DEFAULT '',
    "other_id" UUID,
    "other_name" TEXT NOT NULL DEFAULT '',
    "by_user_id" TEXT NOT NULL,
    "by_name" TEXT NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "inventory_log_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "inventory_log_one_owner" CHECK (("crew_id" IS NULL) <> ("runner_id" IS NULL))
);
CREATE INDEX "inventory_log_crew_id_at_idx" ON "inventory_log"("crew_id", "at");
CREATE INDEX "inventory_log_runner_id_at_idx" ON "inventory_log"("runner_id", "at");
CREATE INDEX "inventory_log_container_id_at_idx" ON "inventory_log"("container_id", "at");
ALTER TABLE "inventory_log" ADD CONSTRAINT "inventory_log_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "inventory_log" ADD CONSTRAINT "inventory_log_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "inventory_log" ADD CONSTRAINT "inventory_log_container_id_fkey" FOREIGN KEY ("container_id") REFERENCES "inventory_containers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
