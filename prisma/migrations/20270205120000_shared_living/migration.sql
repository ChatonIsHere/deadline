-- Bedrooms runners let to other runners in the place they live (shared/sharing.ts)
-- CreateTable
CREATE TABLE "runner_rooms" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "host_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "tenant_id" UUID,
    "offered_to_id" UUID,
    "mode" TEXT NOT NULL,
    "value" INTEGER,
    "ask_mode" TEXT,
    "ask_value" INTEGER,
    "moved" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "runner_rooms_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "runner_rooms_tenant_id_key" ON "runner_rooms"("tenant_id");

-- CreateIndex
CREATE INDEX "runner_rooms_host_id_idx" ON "runner_rooms"("host_id");

-- CreateIndex
CREATE INDEX "runner_rooms_offered_to_id_idx" ON "runner_rooms"("offered_to_id");

-- AddForeignKey
ALTER TABLE "runner_rooms" ADD CONSTRAINT "runner_rooms_host_id_fkey" FOREIGN KEY ("host_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "runner_rooms" ADD CONSTRAINT "runner_rooms_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "runners"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "runner_rooms" ADD CONSTRAINT "runner_rooms_offered_to_id_fkey" FOREIGN KEY ("offered_to_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;
