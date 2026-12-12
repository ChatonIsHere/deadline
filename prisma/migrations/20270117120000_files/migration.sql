-- Folders and files kept by crews and runners, and files sent with chat messages
-- CreateTable
CREATE TABLE "stored_files" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "crew_id" UUID,
    "runner_id" UUID,
    "net_id" UUID,
    "node_id" TEXT,
    "folder_id" UUID,
    "type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "fields" JSONB NOT NULL DEFAULT '{}',
    "image_id" UUID,
    "by_user_id" TEXT NOT NULL,
    "by_name" TEXT NOT NULL,
    "from_name" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stored_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_message_files" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "message_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "fields" JSONB NOT NULL DEFAULT '{}',
    "image_id" UUID,
    "link" BOOLEAN NOT NULL DEFAULT false,
    "file_id" UUID,

    CONSTRAINT "chat_message_files_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "stored_files_crew_id_idx" ON "stored_files"("crew_id");

-- CreateIndex
CREATE INDEX "stored_files_runner_id_idx" ON "stored_files"("runner_id");

-- CreateIndex
CREATE INDEX "stored_files_net_id_idx" ON "stored_files"("net_id");

-- CreateIndex
CREATE INDEX "stored_files_folder_id_idx" ON "stored_files"("folder_id");

-- CreateIndex
CREATE INDEX "stored_files_image_id_idx" ON "stored_files"("image_id");

-- CreateIndex
CREATE INDEX "chat_message_files_message_id_idx" ON "chat_message_files"("message_id");

-- CreateIndex
CREATE INDEX "chat_message_files_image_id_idx" ON "chat_message_files"("image_id");

-- CreateIndex
CREATE INDEX "chat_message_files_file_id_idx" ON "chat_message_files"("file_id");

-- AddForeignKey
ALTER TABLE "stored_files" ADD CONSTRAINT "stored_files_crew_id_fkey" FOREIGN KEY ("crew_id") REFERENCES "crews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stored_files" ADD CONSTRAINT "stored_files_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stored_files" ADD CONSTRAINT "stored_files_net_id_fkey" FOREIGN KEY ("net_id") REFERENCES "net_architectures"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stored_files" ADD CONSTRAINT "stored_files_folder_id_fkey" FOREIGN KEY ("folder_id") REFERENCES "stored_files"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stored_files" ADD CONSTRAINT "stored_files_image_id_fkey" FOREIGN KEY ("image_id") REFERENCES "images"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_message_files" ADD CONSTRAINT "chat_message_files_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "stored_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_message_files" ADD CONSTRAINT "chat_message_files_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "chat_messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_message_files" ADD CONSTRAINT "chat_message_files_image_id_fkey" FOREIGN KEY ("image_id") REFERENCES "images"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Each belongs to a crew or a runner, not both
ALTER TABLE "stored_files" ADD CONSTRAINT "stored_files_owner_check" CHECK (("crew_id" IS NULL) <> ("runner_id" IS NULL));
