-- Compendium entries players make. "data" is what's in the compendium (none until an admin approves
-- it); "sent" is what's waiting for one, or was turned down ("reason"), while "data" stays up.
CREATE TABLE "compendium_entries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "kind" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "data" JSONB,
    "image_id" UUID,
    "sent" JSONB,
    "sent_image_id" UUID,
    "sent_at" TIMESTAMPTZ(3),
    "reason" TEXT,
    "by_user_id" TEXT NOT NULL,
    "by_name" TEXT NOT NULL,
    "reviewed_by" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "compendium_entries_pkey" PRIMARY KEY ("id"),
    -- There's always something: in the compendium, sent in, or both
    CONSTRAINT "compendium_entries_something" CHECK ("data" IS NOT NULL OR "sent" IS NOT NULL)
);
CREATE UNIQUE INDEX "compendium_entries_kind_slug_key" ON "compendium_entries"("kind", "slug");
CREATE INDEX "compendium_entries_by_user_id_idx" ON "compendium_entries"("by_user_id");
CREATE INDEX "compendium_entries_sent_at_idx" ON "compendium_entries"("sent_at");
CREATE INDEX "compendium_entries_image_id_idx" ON "compendium_entries"("image_id");
CREATE INDEX "compendium_entries_sent_image_id_idx" ON "compendium_entries"("sent_image_id");
ALTER TABLE "compendium_entries" ADD CONSTRAINT "compendium_entries_image_id_fkey" FOREIGN KEY ("image_id") REFERENCES "images"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "compendium_entries" ADD CONSTRAINT "compendium_entries_sent_image_id_fkey" FOREIGN KEY ("sent_image_id") REFERENCES "images"("id") ON DELETE SET NULL ON UPDATE CASCADE;
