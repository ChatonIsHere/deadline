-- What runners furnish their bedrooms with (shared/furnishings.ts)
-- CreateTable
CREATE TABLE "furnishings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "runner_id" UUID NOT NULL,
    "entry" TEXT,
    "name" TEXT NOT NULL,
    "cost" INTEGER NOT NULL DEFAULT 0,
    "note" TEXT NOT NULL DEFAULT '',
    "container_id" UUID,
    "by_user_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "furnishings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "furnishings_container_id_key" ON "furnishings"("container_id");

-- CreateIndex
CREATE INDEX "furnishings_runner_id_idx" ON "furnishings"("runner_id");

-- AddForeignKey
ALTER TABLE "furnishings" ADD CONSTRAINT "furnishings_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "furnishings" ADD CONSTRAINT "furnishings_container_id_fkey" FOREIGN KEY ("container_id") REFERENCES "inventory_containers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
