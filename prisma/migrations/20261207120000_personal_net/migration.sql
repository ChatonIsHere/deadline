-- AlterTable
ALTER TABLE "net_architectures" ADD COLUMN     "for_vehicle" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "owner_id" TEXT,
ADD COLUMN     "owner_name" TEXT,
ADD COLUMN     "share_token" TEXT,
ALTER COLUMN "crew_id" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "net_architectures_share_token_key" ON "net_architectures"("share_token");

-- CreateIndex
CREATE INDEX "net_architectures_owner_id_idx" ON "net_architectures"("owner_id");


-- A crew vehicle's architecture is built for a vehicle
UPDATE "net_architectures" SET "for_vehicle" = true WHERE "kind" = 'vehicle';
