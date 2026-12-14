-- Vehicles are a runner's as well as a crew's: one or the other
ALTER TABLE "crew_vehicles" ALTER COLUMN "crew_id" DROP NOT NULL;
ALTER TABLE "crew_vehicles" ADD COLUMN "runner_id" UUID;
CREATE INDEX "crew_vehicles_runner_id_idx" ON "crew_vehicles"("runner_id");
ALTER TABLE "crew_vehicles" ADD CONSTRAINT "crew_vehicles_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "crew_vehicles" ADD CONSTRAINT "crew_vehicles_one_owner" CHECK (("crew_id" IS NULL) <> ("runner_id" IS NULL));
