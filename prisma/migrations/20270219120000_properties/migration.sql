-- Properties behind homes and HQs (src/shared/properties.ts). Homes and HQs there already get theirs when the board starts (PropertiesService)
CREATE TABLE "properties" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "runner_id" UUID,
    "crew_id" UUID,
    "key" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "source" TEXT NOT NULL DEFAULT '',
    "open" BOOLEAN NOT NULL DEFAULT false,
    "rent" INTEGER,
    "price" INTEGER,
    "dt_month" INTEGER NOT NULL,
    "dt_gig" INTEGER NOT NULL,
    "humanity" INTEGER NOT NULL,
    "rooms" JSONB NOT NULL DEFAULT '[]',
    "parking" JSONB NOT NULL DEFAULT '[]',
    "spots" JSONB NOT NULL DEFAULT '[]',
    "owned" BOOLEAN NOT NULL DEFAULT false,
    "home" BOOLEAN NOT NULL DEFAULT false,
    "handover_to_id" UUID,
    "sell_asked_at" TIMESTAMPTZ(3),
    "sell_account_id" UUID,
    "sell_note" TEXT NOT NULL DEFAULT '',
    "sell_by_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "properties_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "properties_one_owner" CHECK (("runner_id" IS NULL) <> ("crew_id" IS NULL))
);
CREATE INDEX "properties_runner_id_idx" ON "properties"("runner_id");
CREATE INDEX "properties_crew_id_idx" ON "properties"("crew_id");
CREATE INDEX "properties_handover_to_id_idx" ON "properties"("handover_to_id");
-- One home, and one HQ, each
CREATE UNIQUE INDEX "properties_runner_home" ON "properties"("runner_id") WHERE "home";
CREATE UNIQUE INDEX "properties_crew_home" ON "properties"("crew_id") WHERE "home";
ALTER TABLE "properties" ADD CONSTRAINT "properties_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "properties" ADD CONSTRAINT "properties_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "properties" ADD CONSTRAINT "properties_handover_to_id_fkey" FOREIGN KEY ("handover_to_id") REFERENCES "runners"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "runners" ADD COLUMN "other_rent" INTEGER NOT NULL DEFAULT 0, ADD COLUMN "home_moved_for" TEXT;
ALTER TABLE "crews" ADD COLUMN "hq_owned" BOOLEAN NOT NULL DEFAULT false, ADD COLUMN "hq_other_rent" INTEGER NOT NULL DEFAULT 0, ADD COLUMN "hq_gives" JSONB, ADD COLUMN "hq_moved_for" TEXT;
ALTER TABLE "crew_improvements" ADD COLUMN "room_id" UUID;
ALTER TABLE "runner_rooms" ADD COLUMN "parking" INTEGER NOT NULL DEFAULT 0, ADD COLUMN "parking_shared" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "furnishings" ADD COLUMN "property_id" UUID, ADD COLUMN "room_id" UUID;
CREATE INDEX "furnishings_property_id_idx" ON "furnishings"("property_id");
ALTER TABLE "furnishings" ADD CONSTRAINT "furnishings_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "downtime_entries" ADD COLUMN "home" JSONB;
