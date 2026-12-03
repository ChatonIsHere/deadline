-- Player fixers' cut of their gigs: a default per fixer, and what each completed gig paid them
ALTER TABLE "runners" ADD COLUMN "fixer_cut" INTEGER;
ALTER TABLE "gigs" ADD COLUMN "fixer_cut_percent" INTEGER;
ALTER TABLE "gigs" ADD COLUMN "fixer_cut_eb" INTEGER;

-- Messages from DEADLINE itself, in a chat of their own that nobody can reply to
ALTER TYPE "chat_kind" ADD VALUE 'system';
ALTER TABLE "chat_messages" ALTER COLUMN "runner_id" DROP NOT NULL;
-- A DEADLINE chat is keyed by its one character, like a direct chat by its two
ALTER TABLE "chats" DROP CONSTRAINT "chats_direct_key_check";
ALTER TABLE "chats" ADD CONSTRAINT "chats_direct_key_check" CHECK (("kind"::text IN ('direct', 'system')) = ("direct_key" IS NOT NULL));
