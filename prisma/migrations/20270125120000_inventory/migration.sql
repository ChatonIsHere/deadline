-- Inventories: rooms, containers in them, and who can see, store and take from each. Runners have one too.
CREATE TABLE "inventory_rooms" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "crew_id" UUID,
    "runner_id" UUID,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "inventory_rooms_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "inventory_rooms_one_owner" CHECK (("crew_id" IS NULL) <> ("runner_id" IS NULL))
);
CREATE INDEX "inventory_rooms_crew_id_idx" ON "inventory_rooms"("crew_id");
CREATE INDEX "inventory_rooms_runner_id_idx" ON "inventory_rooms"("runner_id");
ALTER TABLE "inventory_rooms" ADD CONSTRAINT "inventory_rooms_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "inventory_rooms" ADD CONSTRAINT "inventory_rooms_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "inventory_containers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "crew_id" UUID,
    "runner_id" UUID,
    "room_key" TEXT NOT NULL DEFAULT 'main',
    "room_id" UUID,
    "vehicle_id" UUID,
    "kind" TEXT NOT NULL DEFAULT 'other',
    "name" TEXT NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "access" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "inventory_containers_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "inventory_containers_one_owner" CHECK (("crew_id" IS NULL) <> ("runner_id" IS NULL))
);
CREATE INDEX "inventory_containers_crew_id_idx" ON "inventory_containers"("crew_id");
CREATE INDEX "inventory_containers_runner_id_idx" ON "inventory_containers"("runner_id");
CREATE INDEX "inventory_containers_room_id_idx" ON "inventory_containers"("room_id");
CREATE INDEX "inventory_containers_vehicle_id_idx" ON "inventory_containers"("vehicle_id");
ALTER TABLE "inventory_containers" ADD CONSTRAINT "inventory_containers_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "inventory_containers" ADD CONSTRAINT "inventory_containers_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "inventory_containers" ADD CONSTRAINT "inventory_containers_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "inventory_rooms"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "inventory_containers" ADD CONSTRAINT "inventory_containers_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "crew_vehicles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- What crews keep already goes in one container, with everyone's access as it was: the crew sees it,
-- and the rank that kept it with the founders still does
INSERT INTO "inventory_containers" ("crew_id", "kind", "name", "access")
SELECT c."id", 'shelves', 'Stash',
    '[{"to": "everyone", "can": ["see"]}]'::jsonb
    || CASE WHEN c."inventory_rank" IS NULL THEN '[]'::jsonb
       ELSE jsonb_build_array(jsonb_build_object('to', 'rank:' || c."inventory_rank", 'can', '["see", "store", "take", "manage"]'::jsonb)) END
FROM "crews" c
WHERE EXISTS (SELECT 1 FROM "crew_items" i WHERE i."crew_id" = c."id");

ALTER TABLE "crew_items" ALTER COLUMN "crew_id" DROP NOT NULL;
ALTER TABLE "crew_items" ADD COLUMN "runner_id" UUID, ADD COLUMN "container_id" UUID;
UPDATE "crew_items" i SET "container_id" = c."id" FROM "inventory_containers" c WHERE c."crew_id" = i."crew_id";
ALTER TABLE "crew_items" ALTER COLUMN "container_id" SET NOT NULL;
CREATE INDEX "crew_items_container_id_idx" ON "crew_items"("container_id");
CREATE INDEX "crew_items_runner_id_idx" ON "crew_items"("runner_id");
ALTER TABLE "crew_items" ADD CONSTRAINT "crew_items_container_id_fkey" FOREIGN KEY ("container_id") REFERENCES "inventory_containers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "crew_items" ADD CONSTRAINT "crew_items_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "crew_items" ADD CONSTRAINT "crew_items_one_owner" CHECK (("crew_id" IS NULL) <> ("runner_id" IS NULL));
