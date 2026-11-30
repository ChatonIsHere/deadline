-- AlterTable
ALTER TABLE "crews" ADD COLUMN "inventory_rank" TEXT;

-- CreateTable
CREATE TABLE "crew_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "crew_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "description" TEXT NOT NULL DEFAULT '',
    "by_user_id" TEXT,
    "by_name" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crew_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "crew_items_crew_id_idx" ON "crew_items"("crew_id");

-- AddForeignKey
ALTER TABLE "crew_items" ADD CONSTRAINT "crew_items_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;
