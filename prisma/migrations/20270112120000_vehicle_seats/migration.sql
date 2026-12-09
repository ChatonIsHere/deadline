-- A crew vehicle's seats, the driver's included; null: the book model's, where it's one
ALTER TABLE "crew_vehicles" ADD COLUMN "seats" INTEGER;
