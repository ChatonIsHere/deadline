-- The chat's GIF keyboard: the board's GIPHY key, each player turning it on, and GIFs in messages
ALTER TABLE "settings" ADD COLUMN "giphy_key" TEXT;
ALTER TABLE "user_prefs" ADD COLUMN "gifs" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "chat_messages" ADD COLUMN "gif" JSONB;
