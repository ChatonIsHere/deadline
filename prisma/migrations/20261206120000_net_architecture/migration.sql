-- CreateTable
CREATE TABLE "net_architectures" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "crew_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "vehicle_id" UUID,
    "name" TEXT NOT NULL DEFAULT '',
    "design" JSONB NOT NULL,
    "settings" JSONB NOT NULL,
    "crafter" JSONB NOT NULL DEFAULT '{}',
    "bought_design" JSONB,
    "bought_at" TIMESTAMPTZ(3),
    "bought_by" TEXT,
    "bought_total" INTEGER,
    "by_name" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "net_architectures_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "net_architectures_vehicle_id_key" ON "net_architectures"("vehicle_id");

-- CreateIndex
CREATE INDEX "net_architectures_crew_id_idx" ON "net_architectures"("crew_id");

-- AddForeignKey
ALTER TABLE "net_architectures" ADD CONSTRAINT "net_architectures_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "net_architectures" ADD CONSTRAINT "net_architectures_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "crew_vehicles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

