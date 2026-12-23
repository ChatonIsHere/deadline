-- Where a runner keeps a vehicle: at home while there's room, on the street, or in a space they rent
ALTER TABLE "crew_vehicles" ADD COLUMN "street" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "rented_kind" TEXT,
    ADD COLUMN "rented_until" TIMESTAMPTZ(3),
    ADD COLUMN "parking_sub_id" UUID;
CREATE UNIQUE INDEX "crew_vehicles_parking_sub_id_key" ON "crew_vehicles"("parking_sub_id");
ALTER TABLE "crew_vehicles" ADD CONSTRAINT "crew_vehicles_parking_sub_id_fkey" FOREIGN KEY ("parking_sub_id") REFERENCES "subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
