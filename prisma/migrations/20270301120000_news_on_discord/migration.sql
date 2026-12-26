-- The Discord channel news stories are posted to, and where each story's messages are: its tabloid, and its coupons
ALTER TABLE "settings" ADD COLUMN "news_channel_id" TEXT;
ALTER TABLE "news_articles" ADD COLUMN "discord_channel_id" TEXT,
ADD COLUMN "discord_message_id" TEXT,
ADD COLUMN "discord_coupons_id" TEXT;
