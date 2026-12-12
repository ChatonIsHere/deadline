-- What runners keep files on besides the Inbox and File nodes, and shards crews hold.
-- A runner's default one is a row only once it's renamed or changed: without one it's a Holophone.
-- CreateTable
CREATE TABLE "file_storages" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "crew_id" UUID,
    "runner_id" UUID,
    "kind" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "main" BOOLEAN NOT NULL DEFAULT false,
    "by_user_id" TEXT NOT NULL,
    "by_name" TEXT NOT NULL,
    "from_name" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "file_storages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "file_storages_crew_id_idx" ON "file_storages"("crew_id");

-- CreateIndex
CREATE INDEX "file_storages_runner_id_idx" ON "file_storages"("runner_id");

-- AddForeignKey
ALTER TABLE "file_storages" ADD CONSTRAINT "file_storages_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "file_storages" ADD CONSTRAINT "file_storages_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Each belongs to a crew or a runner, not both
ALTER TABLE "file_storages" ADD CONSTRAINT "file_storages_owner_check" CHECK (("crew_id" IS NULL) <> ("runner_id" IS NULL));

-- A runner has one default
CREATE UNIQUE INDEX "file_storages_main_key" ON "file_storages"("runner_id") WHERE "main";
