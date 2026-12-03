-- One DEADLINE chat per player, like their Discord DMs, rather than one per character. The
-- per-character ones only ever existed on the test server: they go.
DELETE FROM "chats" WHERE "kind"::text = 'system';
ALTER TABLE "chats" ADD COLUMN "user_id" TEXT;
CREATE UNIQUE INDEX "chats_user_id_key" ON "chats"("user_id");
ALTER TABLE "chats" DROP CONSTRAINT "chats_direct_key_check";
ALTER TABLE "chats" ADD CONSTRAINT "chats_direct_key_check" CHECK (("kind" = 'direct') = ("direct_key" IS NOT NULL));
ALTER TABLE "chats" ADD CONSTRAINT "chats_user_id_check" CHECK (("kind"::text = 'system') = ("user_id" IS NOT NULL));
