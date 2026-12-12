-- Which of a crew's drives is its primary storage. None: the board picks one.
-- AlterTable
ALTER TABLE "crews" ADD COLUMN "primary_drive" TEXT;

-- A runner's primary storage can't be a shard any more: those that are become Holophones
UPDATE "file_storages" SET "kind" = 'holophone', "name" = CASE WHEN "name" = 'Shard' THEN 'Holophone' ELSE "name" END WHERE "main" AND "kind" = 'shard';

-- An image is now its picture or a description. With no picture, what it said was the description
UPDATE "stored_files" SET "fields" = ("fields" - 'text') || jsonb_build_object('description', "fields"->'text') WHERE "type" = 'image' AND "image_id" IS NULL AND "fields" ? 'text';
UPDATE "chat_message_files" SET "fields" = ("fields" - 'text') || jsonb_build_object('description', "fields"->'text') WHERE "type" = 'image' AND "image_id" IS NULL AND "fields" ? 'text';
