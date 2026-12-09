-- A crew vehicle's type ("Compact Groundcar", "Superbike"), apart from its model ("AmeriCar EconoCompact")
ALTER TABLE "crew_vehicles" ADD COLUMN "category" TEXT NOT NULL DEFAULT '';
-- The Garage's car is a Compact Groundcar, whatever model it turns out to be
UPDATE "crew_vehicles" SET "category" = 'Compact Groundcar' WHERE "garage";
