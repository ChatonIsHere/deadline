-- What's part of a vehicle: an enclosed one's trunk, and a compartment for each Smuggling Upgrade. The
-- board fills them in for the vehicles there are when it starts
ALTER TABLE "inventory_containers" ADD COLUMN "vehicle_slot" TEXT;
DROP INDEX "inventory_containers_vehicle_id_idx";
CREATE UNIQUE INDEX "inventory_containers_vehicle_id_vehicle_slot_key" ON "inventory_containers"("vehicle_id", "vehicle_slot");
