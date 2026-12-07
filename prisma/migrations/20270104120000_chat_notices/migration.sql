-- Notices the board posts in chats (crew HQ, rent, loans, wills, pay), shown as embeds
ALTER TABLE "chat_messages" ADD COLUMN "notice" JSONB;
