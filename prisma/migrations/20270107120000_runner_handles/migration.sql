-- Handles are fixed now (the link, slug); the shown name (handle) is the alias, kept one of a kind by alias_key
ALTER TABLE "runners" ADD COLUMN "alias_key" TEXT;
UPDATE "runners" SET "alias_key" = "slug";
CREATE UNIQUE INDEX "runners_alias_key_key" ON "runners"("alias_key");

-- Null until their player picks or confirms the handle, once
ALTER TABLE "runners" ADD COLUMN "handle_set_at" TIMESTAMPTZ(3);

-- Links a runner had before confirming a different handle
CREATE TABLE "runner_old_slugs" (
    "slug" TEXT NOT NULL,
    "runner_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "runner_old_slugs_pkey" PRIMARY KEY ("slug")
);
CREATE INDEX "runner_old_slugs_runner_id_idx" ON "runner_old_slugs"("runner_id");
ALTER TABLE "runner_old_slugs" ADD CONSTRAINT "runner_old_slugs_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- NPC fixers have no player to ask: their link today is their handle
UPDATE "runners" SET "handle_set_at" = CURRENT_TIMESTAMP WHERE "owner_id" IS NULL;
