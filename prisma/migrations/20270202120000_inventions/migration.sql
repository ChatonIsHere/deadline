-- Inventions players propose for their runners, and what happened to each (shared/inventions.ts)
-- CreateTable
CREATE TABLE "inventions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "runner_id" UUID NOT NULL,
    "by_user_id" TEXT NOT NULL,
    "by_name" TEXT NOT NULL,
    "route" TEXT NOT NULL,
    "invent_as" TEXT,
    "upgrade" BOOLEAN NOT NULL,
    "kind" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "proposal" JSONB NOT NULL DEFAULT '{}',
    "refs" JSONB NOT NULL DEFAULT '[]',
    "image_id" UUID,
    "pricing" JSONB,
    "dt_put" INTEGER NOT NULL DEFAULT 0,
    "rolled" BOOLEAN NOT NULL DEFAULT false,
    "failures" INTEGER NOT NULL DEFAULT 0,
    "compendium_id" UUID,
    "file_id" UUID,
    "sent_at" TIMESTAMPTZ(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invention_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "invention_id" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "by_user_id" TEXT NOT NULL,
    "by_name" TEXT NOT NULL,
    "admin" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,
    "contents" JSONB,
    "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invention_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "inventions_runner_id_idx" ON "inventions"("runner_id");

-- CreateIndex
CREATE INDEX "inventions_status_idx" ON "inventions"("status");

-- CreateIndex
CREATE INDEX "inventions_image_id_idx" ON "inventions"("image_id");

-- CreateIndex
CREATE INDEX "inventions_compendium_id_idx" ON "inventions"("compendium_id");

-- CreateIndex
CREATE INDEX "inventions_file_id_idx" ON "inventions"("file_id");

-- CreateIndex
CREATE INDEX "invention_events_invention_id_at_idx" ON "invention_events"("invention_id", "at");

-- AddForeignKey
ALTER TABLE "inventions" ADD CONSTRAINT "inventions_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventions" ADD CONSTRAINT "inventions_image_id_fkey" FOREIGN KEY ("image_id") REFERENCES "images"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventions" ADD CONSTRAINT "inventions_compendium_id_fkey" FOREIGN KEY ("compendium_id") REFERENCES "compendium_entries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventions" ADD CONSTRAINT "inventions_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "stored_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invention_events" ADD CONSTRAINT "invention_events_invention_id_fkey" FOREIGN KEY ("invention_id") REFERENCES "inventions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

