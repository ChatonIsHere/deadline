-- Crew vehicles: kind, stats and several pictures

-- CreateTable
CREATE TABLE "crew_vehicle_photos" (
    "vehicle_id" UUID NOT NULL,
    "image_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "crew_vehicle_photos_pkey" PRIMARY KEY ("vehicle_id","image_id")
);

-- CreateIndex
CREATE INDEX "crew_vehicle_photos_image_id_idx" ON "crew_vehicle_photos"("image_id");

-- AddForeignKey
ALTER TABLE "crew_vehicle_photos" ADD CONSTRAINT "crew_vehicle_photos_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "crew_vehicles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crew_vehicle_photos" ADD CONSTRAINT "crew_vehicle_photos_image_id_fkey" FOREIGN KEY ("image_id") REFERENCES "images"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Each vehicle's picture becomes its first
INSERT INTO "crew_vehicle_photos" ("vehicle_id", "image_id", "position")
SELECT "id", "image_id", 0 FROM "crew_vehicles" WHERE "image_id" IS NOT NULL;

-- AlterTable
ALTER TABLE "crew_vehicles" DROP CONSTRAINT "crew_vehicles_image_id_fkey";
DROP INDEX "crew_vehicles_image_id_idx";
ALTER TABLE "crew_vehicles" DROP COLUMN "image_id",
ADD COLUMN     "combat_speed" INTEGER,
ADD COLUMN     "sdp" INTEGER,
ADD COLUMN     "sp" INTEGER,
ADD COLUMN     "top_speed" INTEGER,
ADD COLUMN     "type" TEXT NOT NULL DEFAULT 'land';

-- Vehicles named after a book model get its stats (src/shared/vehicles.ts)
UPDATE "crew_vehicles" AS v
SET "type" = s.type, "sdp" = s.sdp, "sp" = s.sp, "combat_speed" = s.combat_speed, "top_speed" = s.top_speed
FROM (VALUES
    ('Zonda Metrocar', 'land', 25, NULL, 10, 30),
    ('Roadbike', 'land', 35, NULL, 20, 100),
    ('Compact Groundcar', 'land', 50, NULL, 20, 100),
    ('Jetski', 'sea', 35, NULL, 20, 60),
    ('Gyrocopter', 'air', 35, NULL, 20, 100),
    ('High Performance Groundcar', 'land', 50, NULL, 40, 200),
    ('Speedboat', 'sea', 50, NULL, 20, 60),
    ('Helicopter', 'air', 60, NULL, 40, 200),
    ('Superbike', 'land', 35, NULL, 60, 300),
    ('Cabin Cruiser', 'sea', 60, NULL, 10, 15),
    ('AV-4', 'air', 100, NULL, 40, 200),
    ('Super Groundcar', 'land', 50, NULL, 60, 300),
    ('Yacht', 'sea', 100, NULL, 10, 15),
    ('AV-9', 'air', 60, NULL, 60, 300),
    ('Aerozep', 'air', 100, NULL, 20, 100),
    ('SH-45 Patroller', 'air', 35, NULL, 20, 100),
    ('SH-45 Patroller Law', 'air', 35, NULL, 20, 100),
    ('Tanson Bellhop', 'air', 35, NULL, 20, 100),
    ('Dayton TDT 004', 'air', 80, NULL, 40, 200),
    ('Zetatech Destination', 'air', 100, NULL, 40, 200),
    ('Zetatech AeroVox', 'air', 120, NULL, 40, 200),
    ('Zetatech AeroCop', 'air', 120, 13, 40, 200),
    ('Zetatech Herakles', 'air', 120, 13, 40, 200),
    ('Tanson JetBoy Hoverboard', 'land', 10, NULL, 15, 30),
    ('Zonda Molly 1K', 'land', 50, NULL, 20, 60),
    ('AmeriCar EconoCompact', 'land', 50, NULL, 20, 100),
    ('Makigai Ebi', 'land', 35, NULL, 20, 100),
    ('The Harvey 100', 'land', 35, NULL, 20, 100),
    ('The Harriet 100', 'land', 35, NULL, 20, 100),
    ('AmeriCar Family Star Van', 'land', 50, NULL, 20, 100),
    ('Yang''s Wheels Rickshaw', 'land', 35, NULL, 20, 100),
    ('The Harvey Merc', 'land', 35, NULL, 20, 100),
    ('Diego Motors Range Trike', 'land', 55, 13, 20, 100),
    ('Diego Motors Chupacabra', 'land', 70, NULL, 20, 100),
    ('The Grundy', 'land', 70, 13, 20, 100),
    ('Militech Gorgon Security Van', 'land', 50, 13, 20, 100),
    ('The Zacatzontli (the Zac)', 'land', 70, NULL, 20, 100),
    ('Zonda Sliver', 'land', 35, NULL, 20, 100),
    ('Highway Master Artemis', 'land', 35, 13, 20, 100),
    ('TetraCorp Badger Corporate Bus', 'land', 70, 13, 20, 100),
    ('Kaukaz Volkhov', 'land', 55, 13, 20, 100),
    ('The Paladin 500', 'land', 50, 13, 40, 200),
    ('Quadra Thunder-X', 'land', 50, 13, 40, 200),
    ('Zonda Parallax Cybercycle', 'land', 35, 13, 60, 300),
    ('Street King Combat Vehicle', 'land', 70, 13, 40, 200),
    ('TetraCorp America MegaHauler', 'land', 200, 13, 20, 100)
) AS s(name, type, sdp, sp, combat_speed, top_speed)
WHERE lower(v."name") = lower(s.name);
