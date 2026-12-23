-- The vehicle a runner lives or sleeps in (living is "vehicle" or "homeless-vehicle")
ALTER TABLE "runners" ADD COLUMN "home_vehicle_id" UUID;
CREATE INDEX "runners_home_vehicle_id_idx" ON "runners"("home_vehicle_id");
ALTER TABLE "runners" ADD CONSTRAINT "runners_home_vehicle_id_fkey" FOREIGN KEY ("home_vehicle_id") REFERENCES "crew_vehicles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
